import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { activeConversation } from '../../site/page.ts';
import {
  readingScroller,
  savedConversationUrl,
  viewportFor,
  type NavMessage,
} from '../../site/navigation.ts';
import { offsetAtPoint, textSpan } from '../../site/text-position.ts';
import { matches, type Catalog } from './catalog.ts';
import type { Library } from './library.ts';
import { destination, type Motion } from './motion.ts';
import { labelAt, locateQuote, quoteAt } from './quote.ts';
import type { Pin } from './records.ts';

/** 图钉写入当前账号的本机数据库。网页、URL 和 GM 存储都不携带正文原文。 */
export class Marks {
  private ctx: FeatureContext;
  private catalog: Catalog;
  private library: Library;
  private motion: Motion;
  constructor(ctx: FeatureContext, catalog: Catalog, library: Library, motion: Motion) {
    this.ctx = ctx;
    this.catalog = catalog;
    this.library = library;
    this.motion = motion;
  }
  atReadingLine(): void {
    this.catalog.refresh();
    const item = this.catalog.current();
    if (!item) {
      this.ctx.notify(tr('当前没有已加载的消息可钉住。'));
      return;
    }
    const rect = item.element.getBoundingClientRect();
    const viewport = viewportFor(readingScroller(this.ctx.doc, item.element));
    const x = Math.max(
      1,
      Math.min(this.ctx.win.innerWidth - 1, rect.left + Math.min(30, rect.width / 3)),
    );
    const y = Math.max(rect.top + 2, Math.min(rect.bottom - 2, viewport.line));
    this.pin(item, x, y, false);
  }
  /** toggle 为真时，再次点同一处会移除已有图钉。 */
  pin(item: NavMessage, x: number, y: number, toggle: boolean): void {
    const doc = this.ctx.doc;
    const target = destination(doc, this.catalog.items.get(item.key) ?? item);
    if (!target.conversation) {
      this.ctx.notify(tr('对话保存后即可固定正文位置。'));
      return;
    }
    const text = item.element.textContent ?? '';
    const at = offsetAtPoint(item.element, x, y) ?? 0;
    const quote = quoteAt(text, at);
    if (quote) {
      target.quote = quote;
      const line = textSpan(item.element, at) ?? [0, text.length];
      target.label = labelAt(text, at, line) || quote.exact.replace(/\s+/g, ' ').trim();
    }
    void this.library.edit((pins) => {
      const near = pins.find((pin) => {
        if (pin.target.conversation !== target.conversation || !matches(item, pin.target))
          return false;
        if (!quote || !pin.target.quote) return !quote && !pin.target.quote;
        const stored = locateQuote(text, pin.target.quote);
        return stored !== null && Math.abs(stored - at) <= 6;
      });
      if (near) return toggle ? { remove: near.id } : null;
      const id = this.ctx.win.crypto.randomUUID();
      return { add: { id, kind: 'pin', created: Date.now(), target } };
    });
  }
  remove(id: string): void {
    void this.library.edit(() => ({ remove: id }));
  }
  open(pin: Pin): void {
    if (pin.target.conversation === activeConversation(this.ctx.doc)) {
      void this.motion.go(pin.target);
      return;
    }
    // 跨对话时只传图钉标识。浏览器不会把 hash 发给服务器，也无需把文本摘录放进地址。
    const url = savedConversationUrl(this.ctx.doc, pin.target.conversation, pin.target.path);
    if (!url) {
      this.ctx.notify(tr('这个图钉的对话标识无效。'));
      return;
    }
    url.hash = new URLSearchParams({ 'cgt-mark': pin.id }).toString();
    this.ctx.win.open(url.href, '_blank', 'noopener');
  }
}
