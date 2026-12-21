import { TURN_SELECTOR } from '../../site/page.ts';
import {
  readingGestureTarget,
  readingPageAttribute,
  viewportOf,
  type ReadingSurface,
} from '../../site/reading-position.ts';
import { wheelDirection, youtubeEmbed, youtubeOrigin } from '../../site/youtube-wheel.ts';

interface Sample {
  frame: WeakRef<HTMLIFrameElement>;
  direction: number;
  until: number;
}

// 子文档的 wheel 和父时间线的 scroll 由不同渲染进程投递，两种顺序都可能出现。
const MESSAGE_GRACE_MS = 100;
// 已收到真实滚轮时无需暂停阅读锁。进度条上的原生滚动可能晚近半秒才到，
// 在此期间保留这一次方向，下一次时间线位移即消费它。
const NATIVE_SCROLL_MS = 1000;

function inTimeline(surface: ReadingSurface, frame: HTMLIFrameElement) {
  return (
    !frame.ownerDocument.fullscreenElement &&
    surface.page.getAttribute(readingPageAttribute) !== 'false' &&
    surface.page.contains(frame) &&
    !!frame.closest(TURN_SELECTOR) &&
    readingGestureTarget(surface, frame, 'scroll') === 'timeline' &&
    youtubeEmbed(frame.src)
  );
}

// 一次滚轮可以直接把整个视频移出视口。浏览器滑动前后，只要有一端能实际看到它即可。
function inView(frame: HTMLIFrameElement, view: ReturnType<typeof viewportOf>, delta: number) {
  const r = frame.getBoundingClientRect();
  if (!r.width || !r.height || r.right <= view.left || r.left >= view.right) return false;
  return (
    (r.bottom > view.top && r.top < view.bottom) ||
    (r.bottom + delta > view.top && r.top + delta < view.bottom)
  );
}

/** 只有播放器上报的滚轮与本页时间线的同向位移配对，才交出阅读位置。 */
export class PlayerScroll {
  private surface: ReadingSurface | null = null;
  private top = 0;
  private frames: HTMLCollectionOf<HTMLIFrameElement> | null = null;
  private lastSource: WeakRef<HTMLIFrameElement> | null = null;
  private wheel: Sample | null = null;
  private motion: { delta: number; last: number; until: number } | null = null;

  bind(surface: ReadingSurface | null) {
    if (surface === this.surface) return;
    this.surface = surface;
    this.top = surface?.host.scrollTop ?? 0;
    // 实时集合随官网虚拟列表更新；没有嵌入内容的普通聊天无需观察 DOM 或测量坐标。
    this.frames = surface?.host.getElementsByTagName('iframe') ?? null;
    this.lastSource = null;
    this.clear();
  }

  clear() {
    this.wheel = null;
    this.motion = null;
  }

  message(event: MessageEvent, getSurface: () => ReadingSurface | null, now: number): boolean {
    const direction = wheelDirection(event.data);
    if (!direction || !youtubeOrigin(event.origin) || !event.source) return false;
    const surface = getSurface();
    if (!surface || surface !== this.surface || !this.frames) return false;
    // 普通窗口消息不会走到这里。连续滚轮优先复用原播放器，首次才从本时间线找来源。
    const cached = this.lastSource?.deref();
    const frame =
      cached?.contentWindow === event.source
        ? cached
        : Array.from(this.frames).find((f) => f.contentWindow === event.source);
    if (!frame || !inTimeline(surface, frame) || new URL(frame.src).origin !== event.origin)
      return false;
    // 查找缓存和短暂的待配对信号都不应延长已被官网卸载的播放器的生命周期。
    const source = this.lastSource && cached === frame ? this.lastSource : new WeakRef(frame);
    this.lastSource = source;
    const motion = this.motion;
    const view = viewportOf(surface.host);
    if (
      motion &&
      now - motion.last <= MESSAGE_GRACE_MS &&
      Math.sign(motion.delta) === direction &&
      inView(frame, view, motion.delta)
    )
      return true;
    if (inView(frame, view, 0))
      this.wheel = { frame: source, direction, until: now + NATIVE_SCROLL_MS };
    return false;
  }

  moved(surface: ReadingSurface, now: number, alreadyFree: boolean): boolean {
    if (surface !== this.surface) return false;
    const top = surface.host.scrollTop;
    const delta = top - this.top;
    const direction = Math.sign(delta);
    this.top = top;
    if (!direction || !this.frames?.length) return false;
    const wheel = this.wheel;
    this.wheel = null;
    const source = wheel?.frame.deref();
    if (
      wheel &&
      now <= wheel.until &&
      wheel.direction === direction &&
      source &&
      inTimeline(surface, source)
    )
      return true;
    if (alreadyFree) return false;
    const prev = this.motion;
    if (!prev || now - prev.last > MESSAGE_GRACE_MS) {
      const view = viewportOf(surface.host);
      if (!Array.from(this.frames).some((f) => inTimeline(surface, f) && inView(f, view, delta))) {
        this.motion = null;
        return false;
      }
      this.motion = { delta, last: now, until: now + MESSAGE_GRACE_MS };
    } else {
      // 网页自主滚动不能延后截止时间。视频在附近只给信号留出投递时间，读者的旧锚一直保留。
      prev.delta = delta;
      prev.last = now;
    }
    return false;
  }

  correctionDelay(now: number): number {
    return Math.max(0, (this.motion?.until ?? 0) - now);
  }
}
