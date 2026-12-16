import { isDots } from '../../site/page.ts';
import { latestOwnMessage, viewportOf, type ReadingSurface } from '../../site/reading-position.ts';

/** 发送动作之后这么久还没有出现新消息，就当作没发出去。 */
const EXPIRES = 30_000;
/** 官网把新问题顶到上方要一两秒，中途会停顿约半秒，停得更久才算到位。 */
const QUIET = 900;
const LONGEST = 5000;
const STEP = 120;
/** Dot 里自己那条消息停在标题栏下面的位置。 */
const TOP = 64;

/**
 * 阅读锁开着时，读者亲手发出一条消息，意思就是要看这条和它的回复，这时由官网滚动，到位后再锁。
 * 队列自动发送、回复生成和别的设备发来的消息都不算，阅读位置保持不动。
 */
export class SendFollower {
  private readonly doc: Document;
  private pending: { own: string | null; at: number } | null = null;
  private moving: { top: number; last: number; quiet: number; spent: number } | null = null;

  constructor(doc: Document) {
    this.doc = doc;
  }

  submitted(byQueue: boolean, now: number): void {
    this.pending = byQueue ? null : { own: latestOwnMessage(this.doc)?.key ?? null, at: now };
  }

  cancel(): void {
    this.pending = null;
    this.moving = null;
  }

  /** 正在让位时返回多少毫秒后再看一次，Infinity 表示等页面下一次变化。null 表示可以照常锁定。 */
  waiting(surface: ReadingSurface, now: number): number | null {
    const own = this.pending || this.moving ? latestOwnMessage(this.doc) : null;
    if (this.pending && now - this.pending.at > EXPIRES) this.pending = null;
    if (this.pending && own && own.key !== this.pending.own) {
      this.pending = null;
      this.moving = { top: surface.host.scrollTop, last: now, quiet: 0, spent: 0 };
    }
    if (!this.moving) return null;
    const wait = isDots(this.doc)
      ? this.keepInView(surface, own?.element ?? null)
      : this.settle(surface, now);
    if (wait === null) this.moving = null;
    return wait;
  }

  /** 后台标签页不滚动也不计时，所以按每次检查累计，回到前台接着等。 */
  private settle({ host }: ReadingSurface, now: number): number | null {
    const moving = this.moving!;
    const step = Math.min(now - moving.last, STEP * 2);
    moving.quiet = host.scrollTop === moving.top ? moving.quiet + step : 0;
    moving.spent += step;
    moving.top = host.scrollTop;
    moving.last = now;
    return moving.quiet >= QUIET || moving.spent >= LONGEST ? null : STEP;
  }

  /** Dot 的回复接在下面，官网一直跟到底。自己那条快被推出屏幕时停住，前后都还看得到。 */
  private keepInView(surface: ReadingSurface, own: HTMLElement | null): number | null {
    if (!own) return null;
    const view = viewportOf(surface.host);
    const box = own.getBoundingClientRect();
    // 很长的消息保留结尾，给下面的回复留出大半屏。
    const limit = Math.min(TOP, (view.bottom - view.top) * 0.4 - box.height);
    const over = limit - (box.top - view.top);
    if (over < 1) return Infinity;
    surface.host.scrollTo({ top: surface.host.scrollTop - over, behavior: 'instant' });
    return null;
  }
}
