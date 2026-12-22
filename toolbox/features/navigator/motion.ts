import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { activeConversation } from '../../site/page.ts';
import { readingScroller, viewportFor } from '../../site/navigation.ts';
import { textRect } from '../../site/text-position.ts';
import { Catalog, type Item } from './catalog.ts';
import { locateQuote } from './quote.ts';
import type { Destination } from './records.ts';
import { seeker } from './seek.ts';

/** 跳转后这么久还没点“返回”，说明已经在新位置读下去了，按钮收起。 */
const RETURNABLE = 120_000;

interface Place {
  route: string;
  at: number;
  target?: Destination;
  delta: number;
  below: number;
}

function pause(win: Window, signal: AbortSignal, ms: number): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = win.setTimeout(() => finish(true), ms);
    function cancel() {
      finish(false);
    }
    function finish(elapsed: boolean) {
      win.clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      resolve(elapsed);
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

export function destination(doc: Document, item: Item): Destination {
  return {
    conversation: activeConversation(doc) ?? '',
    path: doc.location.pathname,
    title: doc.title.slice(0, 180),
    messageId: item.key,
    turnId: item.turnId,
    role: item.role,
    label: item.label,
    below: item.below,
  };
}

/** 导航只借用官网已经显示的滚动容器。主动扫描更早内容只能由用户点击触发。 */
export class Motion {
  private ctx: FeatureContext;
  private catalog: Catalog;
  private work: AbortController | null = null;
  private back: Place | null = null;
  scanning = false;
  private render: () => void;

  constructor(ctx: FeatureContext, catalog: Catalog, render: () => void) {
    this.ctx = ctx;
    this.catalog = catalog;
    this.render = render;
  }

  get canReturn(): boolean {
    return this.back?.route === this.route() && Date.now() - this.back.at < RETURNABLE;
  }
  private route(): string {
    return this.ctx.doc.location.pathname;
  }

  private scroll(host: HTMLElement, top: number): void {
    this.ctx.doc.dispatchEvent(new this.ctx.win.Event('cgt:navigate-reading'));
    host.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  }

  private toDistance(below: number): void {
    const host = readingScroller(this.ctx.doc);
    this.scroll(host, host.scrollHeight - below);
  }

  remember(): void {
    this.catalog.refresh();
    const item = this.catalog.current();
    const host = readingScroller(this.ctx.doc, item?.element);
    const saved = item && this.catalog.items.get(item.key);
    this.back = {
      route: this.route(),
      at: Date.now(),
      below: host.scrollHeight - host.scrollTop,
      delta: item ? item.element.getBoundingClientRect().top - viewportFor(host).line : 0,
      target: saved ? destination(this.ctx.doc, saved) : undefined,
    };
    this.render();
    this.ctx.win.setTimeout(() => !this.ctx.signal.aborted && this.render(), RETURNABLE + 50);
  }

  cancel(): void {
    this.work?.abort();
    this.work = null;
    if (this.scanning) {
      this.scanning = false;
      this.render();
    }
  }

  reset(): void {
    this.cancel();
    this.back = null;
  }

  private begin(): AbortSignal {
    this.cancel();
    this.work = new AbortController();
    return this.work.signal;
  }

  /** 失去原句时只定位到已核实的消息，并告知用户文字可能发生变化。 */
  private async position(
    target: Destination,
    delta: number,
    signal: AbortSignal,
  ): Promise<boolean> {
    const { doc, win } = this.ctx;
    const path = this.route();
    const seek = seeker(this.catalog, target);
    for (let tick = 0; tick < 28 && !signal.aborted && path === this.route(); tick++) {
      this.catalog.refresh();
      const hit = this.catalog.find(target);
      const host = readingScroller(doc, hit?.element ?? this.catalog.mounted[0]?.element);
      if (hit) {
        const offset = target.quote
          ? locateQuote(hit.element.textContent ?? '', target.quote)
          : null;
        const rect =
          (offset !== null && textRect(hit.element, offset)) || hit.element.getBoundingClientRect();
        this.scroll(host, host.scrollTop + rect.top - viewportFor(host).line - delta);
        if (target.quote && offset === null)
          this.ctx.notify(tr('已定位到消息，原来钉住的文字可能已修改。'));
        return true;
      }
      const top = seek(host);
      if (top === 'unknown') return false;
      if (top !== null) this.scroll(host, top);
      if (!(await pause(win, signal, 110))) break;
    }
    return false;
  }

  async go(target: Destination): Promise<void> {
    const signal = this.begin();
    this.remember();
    if (target.conversation && target.conversation !== activeConversation(this.ctx.doc)) return;
    let found = await this.position(target, 0, signal);
    if (!found && !signal.aborted && !this.catalog.known(target)) {
      // 官网只先载入最近几轮，较早的图钉要往上翻到它出现为止。
      this.ctx.notify(tr('这条在更早的内容里，正在往上找…'));
      await this.climb(signal, () => !!this.catalog.find(target));
      found = !signal.aborted && (await this.position(target, 0, signal));
    }
    if (!found && !signal.aborted)
      this.ctx.notify(tr('没有找到这条消息，它可能在另一个分支里，或者已被编辑。'));
    this.render();
  }

  async goBack(): Promise<void> {
    const place = this.back;
    if (!place || place.route !== this.route()) return;
    const signal = this.begin();
    this.back = null;
    const found = place.target && (await this.position(place.target, place.delta, signal));
    if (!found && !signal.aborted && place.route === this.route()) {
      this.toDistance(place.below);
    }
    this.render();
  }

  /** 逐屏往上翻，让官网补齐更早的内容。到顶、找到目标或用户动手时停下。 */
  private async climb(signal: AbortSignal, found: () => boolean): Promise<void> {
    const route = this.route();
    const host = readingScroller(this.ctx.doc);
    this.scanning = true;
    this.render();
    let settled = 0;
    let previous = '';
    const deadline = Date.now() + 60_000;
    try {
      while (
        !signal.aborted &&
        Date.now() < deadline &&
        this.route() === route &&
        host.isConnected
      ) {
        // 每次保留半屏重叠，虚拟化列表有共同条目才可恢复页面上的真实顺序。
        this.scroll(host, host.scrollTop - Math.max(120, host.clientHeight * 0.6));
        if (!(await pause(this.ctx.win, signal, host.scrollTop <= 2 ? 350 : 80))) return;
        this.catalog.refresh(true);
        if (found()) return;
        const extent = host.scrollHeight + '/' + this.catalog.order.length;
        settled = host.scrollTop <= 2 && extent === previous ? settled + 1 : 0;
        previous = extent;
        if (settled >= 5) return;
      }
    } finally {
      if (this.work?.signal === signal) {
        this.scanning = false;
        this.render();
      }
    }
  }

  async scanEarlier(): Promise<void> {
    if (this.scanning) {
      this.cancel();
      return;
    }
    const before = this.back;
    const signal = this.begin();
    this.remember();
    const restore = this.back;
    const route = this.route();
    await this.climb(signal, () => false);
    if (signal.aborted || this.route() !== route) return;
    this.ctx.notify(tr('已收录官网本次载入的 {0} 条消息。', this.catalog.order.length));
    if (restore?.target) {
      const restored = await this.position(restore.target, restore.delta, signal);
      if (!restored && !signal.aborted) this.toDistance(restore.below);
    }
    if (this.work?.signal !== signal) return;
    this.back = before;
    this.render();
  }
}
