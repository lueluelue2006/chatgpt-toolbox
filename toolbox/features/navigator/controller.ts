import type { FeatureContext } from '../../core/feature.ts';
import { matchesShortcut } from '../../core/shortcuts.ts';
import { activeConversation } from '../../site/page.ts';
import { affectsTimeline, hasTimeline, isBottomControl, messageAt } from '../../site/navigation.ts';
import { watchActiveScope } from '../../storage/account.ts';
import { Catalog } from './catalog.ts';
import { Library } from './library.ts';
import { Marks } from './marks.ts';
import { destination, Motion } from './motion.ts';
import { NavigatorPanel } from './panel.ts';
import { PinLayer } from './pin-layer.ts';
import type { Pin } from './records.ts';
import { rowsFor, type NavRow } from './rows.ts';

export const PREVIOUS = 'navigator.previous',
  NEXT = 'navigator.next';

export class NavigationApp {
  private ctx: FeatureContext;
  private catalog: Catalog;
  private motion: Motion;
  private library: Library;
  private marks: Marks;
  private panel: NavigatorPanel;
  private pins: PinLayer;
  private route: string;
  private timer = 0;
  private frame = 0;
  private loadingMark = false;
  private selected = '';
  private cachedPins: { route: string | null; all: Pin[]; pins: Pin[] } | null = null;

  constructor(ctx: FeatureContext) {
    this.ctx = ctx;
    this.route = ctx.doc.location.pathname;
    this.catalog = new Catalog(ctx.doc);
    this.motion = new Motion(ctx, this.catalog, () => this.render());
    this.library = new Library(ctx, () => this.schedule());
    this.marks = new Marks(ctx, this.catalog, this.library, this.motion);
    this.panel = new NavigatorPanel(ctx, {
      refresh: () => {
        if (!this.panel.open) this.motion.cancel();
        this.refresh();
      },
      choose: (row, action) => this.choose(row, action),
      scan: () => void this.motion.scanEarlier(),
      back: () => void this.motion.goBack(),
      pin: () => this.marks.atReadingLine(),
    });
    this.pins = new PinLayer(this.panel.root, (pin, remove) => {
      if (remove) this.marks.remove(pin.id);
      else this.marks.open(pin);
    });
    this.bind();
    this.render();
    this.schedule();
  }

  open(): void {
    this.panel.show();
  }

  private bind(): void {
    const { doc, win, signal } = this.ctx;
    const observe = new win.MutationObserver((changes) => {
      if (this.route !== doc.location.pathname) {
        this.routeChange();
        return;
      }
      if (
        activeConversation(doc) &&
        !this.panel.open &&
        !this.localPins().length &&
        !this.fragment()
      )
        return;
      if (
        changes.some(
          (change) =>
            affectsTimeline(change.target, false) ||
            [...change.addedNodes, ...change.removedNodes].some((node) => affectsTimeline(node)),
        )
      )
        this.schedule();
    });
    observe.observe(doc.documentElement, { subtree: true, childList: true, characterData: true });
    const unwatch = watchActiveScope(doc, () => {
      this.motion.reset();
      this.catalog.reset();
      this.library.reset();
      this.render();
      this.schedule();
    });
    win.addEventListener('popstate', () => this.routeChange(), { signal });
    win.addEventListener('hashchange', () => this.schedule(), { signal });
    win.addEventListener(
      'focus',
      () => {
        void this.library.reload();
        this.schedule();
      },
      { signal },
    );
    doc.addEventListener('scroll', () => this.scrolled(), { signal, capture: true, passive: true });
    for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'input'] as const) {
      doc.addEventListener(
        event,
        (input) => {
          // 导航面板的“停止载入”按钮自己结束扫描。pointerdown 提前取消会让随后的 click 误启动新扫描。
          if (!this.fromToolbox(input)) this.motion.cancel();
        },
        {
          signal,
          capture: true,
          passive: true,
        },
      );
    }
    doc.addEventListener('click', (event) => this.pageClick(event), { signal, capture: true });
    doc.addEventListener('keydown', (event) => this.key(event), { signal });
    this.ctx.onCleanup(() => {
      win.clearTimeout(this.timer);
      win.cancelAnimationFrame(this.frame);
      observe.disconnect();
      unwatch();
      this.motion.reset();
      this.library.reset();
    });
  }

  private routeChange(): void {
    const path = this.ctx.doc.location.pathname;
    if (this.route !== path) {
      this.route = path;
      this.motion.reset();
      this.catalog.reset();
      this.selected = '';
      this.pins.update(this.catalog, []);
    }
    this.schedule();
  }
  private schedule(): void {
    if (this.ctx.signal.aborted || this.timer) return;
    this.timer = this.ctx.win.setTimeout(() => {
      this.timer = 0;
      this.refresh();
    }, 120);
  }
  private refresh(): void {
    if (this.ctx.signal.aborted) return;
    if (this.route !== this.ctx.doc.location.pathname) {
      this.routeChange();
      return;
    }
    if (this.panel.open || this.localPins().length || this.fragment()) this.catalog.refresh();
    this.render();
    void this.library.ensure().then(() => this.followFragment());
  }
  private localPins(): Pin[] {
    const route = activeConversation(this.ctx.doc);
    const all = this.library.pins;
    if (this.cachedPins?.route === route && this.cachedPins.all === all)
      return this.cachedPins.pins;
    const pins = route ? all.filter((pin) => pin.target.conversation === route) : [];
    this.cachedPins = { route, all, pins };
    return pins;
  }
  private render(): void {
    if (this.ctx.signal.aborted || !this.panel || !this.pins) return;
    const doc = this.ctx.doc;
    const route = activeConversation(doc);
    const available = !!route || hasTimeline(doc);
    this.panel.setVisible(available, this.motion.canReturn, this.catalog.order.length);
    this.pins.update(this.catalog, this.localPins());
    if (!this.panel.open) return;
    this.selected = this.catalog.current()?.key ?? '';
    this.panel.update(
      rowsFor(this.panel.filters, this.catalog, this.library.pins, route, this.selected),
      !!route && this.library.available,
      this.motion.scanning,
    );
  }
  private scrolled(): void {
    if ((!this.panel.open && !this.localPins().length) || this.frame) return;
    this.frame = this.ctx.win.requestAnimationFrame(() => {
      this.frame = 0;
      if (this.panel.open && this.selected !== this.catalog.current()?.key) this.render();
      else this.pins.update(this.catalog, this.localPins());
    });
  }
  private pageClick(event: MouseEvent): void {
    const el = event.target;
    if (!(el instanceof this.ctx.win.Element) || this.fromToolbox(event)) return;
    if (event.button === 0 && isBottomControl(this.ctx.doc, el)) {
      this.motion.remember();
      return;
    }
    if (
      !event.altKey ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      el.closest('a[href], button, input, textarea, [role="button"], [contenteditable="true"]')
    )
      return;
    const hit = messageAt(this.ctx.doc, el);
    if (!hit) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.marks.pin(hit, event.clientX, event.clientY, true);
  }
  private fromToolbox(event: Event): boolean {
    return event
      .composedPath()
      .some((p) => p instanceof this.ctx.win.Element && p.hasAttribute('data-toolbox-ui'));
  }
  private key(event: KeyboardEvent): void {
    if (
      event.repeat ||
      !(event.target instanceof this.ctx.win.Element) ||
      event.target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')
    )
      return;
    const previous = matchesShortcut(event, this.ctx.settings.get(PREVIOUS, 'Meta+ArrowUp'));
    const next = matchesShortcut(event, this.ctx.settings.get(NEXT, 'Meta+ArrowDown'));
    if (!previous && !next) return;
    this.catalog.refresh();
    const current = this.catalog.current();
    const index = this.catalog.order.indexOf(current?.key ?? '');
    const key = this.catalog.order[index + (previous ? -1 : 1)];
    const target = key && this.catalog.items.get(key);
    if (!target) return;
    event.preventDefault();
    void this.motion.go(destination(this.ctx.doc, target));
  }
  private choose(row: NavRow, action: 'open' | 'remove'): void {
    if (row.kind === 'message') {
      const item = this.catalog.items.get(row.id);
      if (item) void this.motion.go(destination(this.ctx.doc, item));
      return;
    }
    const pin = this.library.pins.find((entry) => entry.id === row.id);
    if (!pin) return;
    if (action === 'remove') this.marks.remove(pin.id);
    else this.marks.open(pin);
  }
  private fragment(): string | null {
    const hash = this.ctx.doc.location.hash;
    return hash.startsWith('#cgt-mark=')
      ? new URLSearchParams(hash.slice(1)).get('cgt-mark')
      : null;
  }
  private async followFragment(): Promise<void> {
    const id = this.fragment();
    if (!id || this.loadingMark || !this.library.available || this.ctx.signal.aborted) return;
    const record = this.library.pins.find((pin) => pin.id === id);
    if (!record || record.target.conversation !== activeConversation(this.ctx.doc)) return;
    this.loadingMark = true;
    try {
      await this.motion.go(record.target);
      if (this.fragment() === id) {
        const { history, location } = this.ctx.win;
        history.replaceState(history.state, '', location.pathname + location.search);
      }
    } finally {
      this.loadingMark = false;
    }
  }
}
