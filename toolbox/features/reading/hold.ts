import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { activeConversation, composer, isDots, userMessageEditForm } from '../../site/page.ts';
import {
  affectsReadingLayout,
  findReadingSurface,
  opensHistoryEntry,
  readingPageAttribute,
  readingRoute,
  siteRestoresPosition,
  type ReadingSurface,
} from '../../site/reading-position.ts';
import { onComposerSubmit } from '../../site/sending/submit-gesture.ts';
import { timelineTail } from '../../site/timeline-tail.ts';
import { observeTurnRequests } from '../../site/turn-requests.ts';
import { captureAnchor, holdAnchor, type ReadingAnchor } from './anchor.ts';
import { BeforePaint } from './before-paint.ts';
import { DraftSize } from './draft-size.ts';
import { SendFollower } from './follow-send.ts';
import { ScrollGestures } from './gestures.ts';
import { StreamJoin } from './join-stream.ts';

/** 点发送后，草稿清空、新问题出现、官网平滑滚动都在这段时间里。 */
const SENDING = 4000;

/** 每次开启创建独立实例。关闭后取消全部可在将来把页面拉回的观察器、手势监听和定时器。 */
class PositionHold {
  private readonly ctx: FeatureContext;
  private readonly lifetime: AbortController;
  private readonly size: ResizeObserver;
  private readonly tree: MutationObserver;
  private readonly gestures: ScrollGestures;
  private readonly follower: SendFollower;
  private readonly join: StreamJoin;
  private readonly draft: DraftSize;
  private readonly paint: BeforePaint;
  private route: string;
  private awaitingReader: boolean;
  private firstMessage: string | null = null;
  private surface: ReadingSurface | null = null;
  private content: Element | null = null;
  private anchor: ReadingAnchor | null = null;
  private frame = 0;
  private timer = 0;
  private lastDiagnostic = '';
  private sentAt = -Infinity;
  private noSurfaceSince: number | null = null;

  constructor(ctx: FeatureContext, chosenHere: boolean) {
    this.ctx = ctx;
    const { doc, win } = ctx;
    this.route = readingRoute(doc);
    this.awaitingReader = !chosenHere && siteRestoresPosition(doc);
    this.lifetime = new win.AbortController();
    const { signal } = this.lifetime;
    this.size = new win.ResizeObserver(this.schedule);
    this.tree = new win.MutationObserver(this.onChanges);
    this.tree.observe(doc, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [readingPageAttribute],
    });
    this.gestures = new ScrollGestures(ctx, signal, {
      surface: () => (this.route === readingRoute(doc) ? this.surface : null),
      yieldFor: (delay, deliberate) => {
        this.syncRoute();
        if (deliberate) {
          this.awaitingReader = false;
          this.follower.cancel();
        }
        this.anchor = null;
        this.later(delay);
      },
      scrolled: () => {
        // 编辑或历史跳转后由官网恢复位置。首页首条换到会话地址时仍需在滚动中核对消息标识。
        if (!this.awaitingReader || this.firstMessage) this.schedule();
      },
    });
    this.follower = new SendFollower(doc);
    this.join = new StreamJoin(doc);
    this.draft = new DraftSize(doc, this.onDraftResized);
    this.paint = new BeforePaint(win, this.displaced, this.correctNow);
    onComposerSubmit(doc, signal, 'reading', this.onSubmitted);
    doc.addEventListener('visibilitychange', this.schedule, { signal });
    doc.addEventListener('load', this.onContentLoad, { capture: true, signal });
    win.addEventListener('resize', this.schedule, { signal });
    win.addEventListener(
      'popstate',
      () => {
        // 两个历史条目可以属于同一对话的不同搜索命中，后退也由官网定位。
        if (activeConversation(doc)) this.awaitHistory();
        this.schedule();
      },
      { signal },
    );
    win.addEventListener('hashchange', this.schedule, { signal });
    const capture = { capture: true, signal };
    win.addEventListener('click', this.onHistoryEntry, capture);
    win.addEventListener('keydown', this.onHistoryEntry, capture);
    // 原生表单比网络回执更早。新消息出现前先守住当前行，出现后由 follower 决定要不要跟过去。
    doc.addEventListener(
      'submit',
      (e) => {
        if (userMessageEditForm(doc, e.target)) this.awaitHistory();
        else if (e.target === composer(doc)) this.onSend();
      },
      capture,
    );
    observeTurnRequests(
      win,
      signal,
      (event) => {
        if (event.phase !== 'dispatch' || event.kind !== 'send' || event.internalContinuation)
          return;
        const current = activeConversation(doc);
        if (current && event.conversationId && current !== event.conversationId) return;
        // 编辑在同一 URL 换分支，旧后文可能立即卸载。它也会发 send 请求，但这次
        // 派发不能像底栏追加那样重新锁住旧位置。已经开始手动滚动时由读者继续接管。
        if (event.origin === 'message-edit') {
          if (!this.gestures.active) this.awaitHistory();
          return;
        }
        this.syncRoute();
        if (!current && doc.location.pathname === '/') this.firstMessage = event.messageId;
        this.onSend();
      },
      (message) => ctx.report(tr('阅读锁'), message),
      { streams: false },
    );
    this.schedule();
  }

  /** 正在让位时没有锚，官网怎么滚都不管。 */
  private displaced = (top: number) => !!this.anchor && Math.abs(top - this.anchor.scrollTop) >= 1;

  private correctNow = () => {
    this.ctx.win.cancelAnimationFrame(this.frame);
    this.tick();
  };

  private onSubmitted = (byQueue: boolean) => {
    const now = this.ctx.win.performance.now();
    this.follower.submitted(byQueue, now);
    if (isDots(this.ctx.doc)) return;
    // 普通对话里发送也不滚。刚打字时的让位还没过期的话，从现在起就收回。
    this.sentAt = now;
    this.gestures.reset();
    this.schedule();
  };

  private onDraftResized = (shrank: boolean) => {
    if (shrank && this.ctx.win.performance.now() - this.sentAt < SENDING) {
      // 发送后草稿清空，输入框变矮。这时让位，官网就会趁机把新问题顶上来。
      // 正文最多被浏览器顺势挪一下，从挪完的地方接着锁。
      this.anchor = null;
      this.schedule();
    } else this.gestures.draftResized();
  };

  private onChanges = (changes: MutationRecord[]) => {
    const surface = this.surface;
    if (
      !surface ||
      readingRoute(this.ctx.doc) !== this.route ||
      !surface.host.isConnected ||
      !surface.page.isConnected ||
      changes.some((change) => affectsReadingLayout(surface.page, change))
    ) {
      this.schedule();
    }
  };

  private onContentLoad = (event: Event) => {
    // 之前一轮的图片在后台完成解码也能让当前行下移，期间未必会产生 DOM 变更。
    if (event.target instanceof this.ctx.win.Element && this.surface?.host.contains(event.target))
      this.schedule();
  };

  private schedule = () => {
    if (!this.frame && !this.ctx.doc.hidden && !this.lifetime.signal.aborted) {
      this.frame = this.ctx.win.requestAnimationFrame(this.tick);
    }
  };

  private diagnostic(ok: boolean | null, detail: string) {
    if (detail === this.lastDiagnostic) return;
    this.lastDiagnostic = detail;
    this.ctx.diagnose('reading.position', ok, detail);
  }

  private later(delay: number) {
    this.ctx.win.clearTimeout(this.timer);
    this.timer = this.ctx.win.setTimeout(this.schedule, Math.max(1, Math.ceil(delay)));
  }

  private onHistoryEntry = (event: MouseEvent | KeyboardEvent) => {
    if (opensHistoryEntry(this.ctx.doc, event)) this.awaitHistory();
  };

  private awaitHistory() {
    this.firstMessage = null;
    this.releasePosition(true);
  }

  private releasePosition(awaitingReader: boolean) {
    this.anchor = null;
    this.follower.cancel();
    this.join.reset();
    this.gestures.reset();
    this.noSurfaceSince = null;
    this.awaitingReader = awaitingReader;
  }

  private syncRoute() {
    const route = readingRoute(this.ctx.doc);
    if (route === this.route) return;
    // 切换对话时地址、虚拟列表和历史滚动位置分多次提交。即使布局已标成 measured，
    // 官网仍会恢复位置。由读者下一次滚动、跳转或发送交接；正在生成的对话由 StreamJoin 接手。
    this.releasePosition(route === '/' || siteRestoresPosition(this.ctx.doc));
    if (this.route !== '/') this.firstMessage = null;
    this.route = route;
  }

  private onSend() {
    this.syncRoute();
    if (!this.awaitingReader) return;
    this.awaitingReader = false;
    this.bind(findReadingSurface(this.ctx.doc, this.surface));
    if (this.surface && !this.gestures.active) this.anchor = captureAnchor(this.surface);
    this.schedule();
  }

  private bind(next: ReadingSurface | null) {
    const content = next?.host.firstElementChild ?? null;
    if (next === this.surface && content === this.content) return;
    this.size.disconnect();
    this.paint.bind(next?.host ?? null);
    this.surface = next;
    this.gestures.bind(next);
    this.content = content;
    if (next) {
      this.size.observe(next.host);
      if (content) this.size.observe(content);
    }
  }

  private tick = () => {
    this.frame = 0;
    if (this.lifetime.signal.aborted || this.ctx.doc.hidden) return;
    this.syncRoute();
    this.bind(findReadingSurface(this.ctx.doc, this.surface));
    if (!this.surface) {
      if (this.anchor) {
        const now = this.ctx.win.performance.now();
        this.noSurfaceSince ??= now;
        if (now - this.noSurfaceSince >= 2000) this.anchor = null;
        else this.later(2000 - (now - this.noSurfaceSince));
      }
      this.diagnostic(null, tr('进入有消息的对话后检查阅读滚动区'));
      return;
    }
    this.noSurfaceSince = null;
    this.draft.follow(this.surface.page);
    if (this.follower.yielding(this.surface, this.ctx.win.performance.now())) {
      this.anchor = null;
      this.awaitingReader = false;
      this.diagnostic(true, tr('刚在 Dot 发出新消息，等自己那条到位后再锁定'));
      return;
    }
    if (this.awaitingReader) {
      // 首页发首条消息也会换 URL；只有新时间线承认同一条用户消息才接续这次发送。
      const user = this.firstMessage && timelineTail(this.ctx.doc).userId;
      this.awaitingReader = !user || user !== this.firstMessage;
      if (user) this.firstMessage = null;
      if (this.awaitingReader) {
        const left = this.join.waiting(this.surface, this.ctx.win.performance.now());
        if (left !== null) {
          if (left !== Infinity) this.later(left);
          this.diagnostic(
            null,
            tr('已交给官网恢复阅读位置，手动滚动、发送，或回复正在生成且位置已稳定时开始锁定'),
          );
          return;
        }
        this.awaitingReader = false;
        this.firstMessage = null;
      }
    }
    if (this.gestures.active) return;
    const delay = this.gestures.correctionDelay;
    if (delay > 0) {
      // 浏览器可能先滚动时间线，下一项任务才投递播放器的滚轮，此时继续保留旧锚。
      this.later(delay);
      return;
    }
    this.anchor ??= captureAnchor(this.surface);
    if (
      !this.anchor.turn &&
      !this.anchor.key &&
      this.surface.host.scrollHeight <= this.surface.host.clientHeight + 1
    ) {
      // 首页也可能预挂一条空时间线。首轮出现后再取文字锚，而非把新聊天一直钉在像素零点。
      this.anchor = null;
      this.diagnostic(null, tr('阅读区尚未出现可锁定的内容'));
      return;
    }
    const { surface, anchor } = this;
    const state = this.paint.own(() => holdAnchor(surface, anchor, this.ctx.win.performance.now()));
    if (state === 'waiting') {
      this.later(310);
    } else if (state === 'recapture') {
      this.anchor = captureAnchor(this.surface);
      this.diagnostic(false, tr('原文字未重新挂载，已在当前可见内容重新定位'));
    } else {
      this.diagnostic(true, tr('当前滚动区可跟踪，手动滚动后会重新记录阅读位置'));
    }
  };

  stop = () => {
    this.lifetime.abort();
    this.tree.disconnect();
    this.size.disconnect();
    this.draft.stop();
    this.paint.bind(null);
    this.ctx.win.cancelAnimationFrame(this.frame);
    this.ctx.win.clearTimeout(this.timer);
    this.anchor = null;
    this.surface = null;
    this.content = null;
  };
}

export function startHolding(ctx: FeatureContext, chosenHere: boolean): () => void {
  return new PositionHold(ctx, chosenHere).stop;
}
