import { isDots } from '../../site/page.ts';
import { latestOwnMessage, viewportOf, type ReadingSurface } from '../../site/reading-position.ts';

/** 发送动作之后这么久还没有出现新消息，就当作没发出去。 */
const EXPIRES = 30_000;
/** Dot 里自己那条消息停在标题栏下面的位置。 */
const TOP = 64;

/**
 * 只管 Dot，普通对话发送后不滚动。
 * Dot 像即时消息，读者亲手发出一条后由官网跟到底，自己那条快被推出屏幕时停住再锁。
 * 回复和别的设备发来的消息都不算，阅读位置保持不动。
 */
export class SendFollower {
  private readonly doc: Document;
  private pending: { own: string | null; at: number } | null = null;
  private moving = false;

  constructor(doc: Document) {
    this.doc = doc;
  }

  submitted(byQueue: boolean, now: number): void {
    this.pending =
      byQueue || !isDots(this.doc)
        ? null
        : { own: latestOwnMessage(this.doc)?.key ?? null, at: now };
  }

  cancel(): void {
    this.pending = null;
    this.moving = false;
  }

  /** 正在让位时返回 true，等页面下一次变化再看。false 表示可以照常锁定。 */
  yielding(surface: ReadingSurface, now: number): boolean {
    const own = this.pending || this.moving ? latestOwnMessage(this.doc) : null;
    if (this.pending && now - this.pending.at > EXPIRES) this.pending = null;
    if (this.pending && own && own.key !== this.pending.own) {
      this.pending = null;
      this.moving = true;
    }
    if (this.moving) this.moving = this.keepInView(surface, own?.element ?? null);
    return this.moving;
  }

  /** Dot 的回复接在下面，官网一直跟到底。自己那条快被推出屏幕时停住，前后都还看得到。 */
  private keepInView(surface: ReadingSurface, own: HTMLElement | null): boolean {
    if (!own) return false;
    const view = viewportOf(surface.host);
    const box = own.getBoundingClientRect();
    // 很长的消息保留结尾，给下面的回复留出大半屏。
    const limit = Math.min(TOP, (view.bottom - view.top) * 0.4 - box.height);
    const over = limit - (box.top - view.top);
    if (over < 1) return true;
    surface.host.scrollTo({ top: surface.host.scrollTop - over, behavior: 'instant' });
    return false;
  }
}
