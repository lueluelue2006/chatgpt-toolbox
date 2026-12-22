import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { ACTIVE_PAGE_ATTRIBUTE, isDots, TURN_STATE_ATTRIBUTE } from '../../site/page.ts';
import {
  changedWithinTurn,
  readReadingFrame,
  REPLY_ATTRIBUTES,
  type ReadingFrame,
} from '../../site/reading.ts';
import { compactComposerInset } from '../../site/reading-style.ts';
import { onComposerSubmit } from '../../site/sending/submit-gesture.ts';
import { observeTurnRequests } from '../../site/turn-requests.ts';
import { addStyle } from './appearance.ts';
import { DotTimer } from './dot-timer.ts';
import { ReplyLedger, type TimedReply } from './reply-ledger.ts';
import { pauseTiming } from './timer-state.ts';
import { makeTimerView } from './timer-view.ts';

class ResponseTimer {
  private readonly ctx: FeatureContext;
  private readonly ledger = new ReplyLedger();
  private readonly view: ReturnType<typeof makeTimerView>;
  private readonly dots: DotTimer;
  private current: TimedReply | null = null;
  private last: ReadingFrame | null = null;
  private path = '';
  private ticker = 0;
  private pending = 0;
  private immediate = false;
  private changed = false;

  constructor(ctx: FeatureContext) {
    this.ctx = ctx;
    this.view = makeTimerView(ctx.doc);
    this.dots = new DotTimer(ctx);
  }

  start(): void {
    const ctx = this.ctx;
    ctx.onCleanup(() => this.view.host.remove());
    onComposerSubmit(ctx.doc, ctx.signal, 'clock', () =>
      (isDots(ctx.doc) ? this.dots : this.ledger).submitted(Date.now()),
    );
    const observer = new ctx.win.MutationObserver((records) => this.onMutation(records));
    observer.observe(ctx.doc.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: REPLY_ATTRIBUTES,
    });
    // 图片解码不引发文本变化。捕获 load 能确认纯图回复的结果已经可供用户查看。
    ctx.doc.addEventListener(
      'load',
      (e) => {
        if ((e.target as Element | null)?.tagName === 'IMG') this.schedule();
      },
      { capture: true, signal: ctx.signal },
    );
    ctx.doc.addEventListener(
      'visibilitychange',
      () => {
        this.scan();
        this.display();
      },
      { signal: ctx.signal },
    );
    ctx.win.addEventListener('popstate', () => this.schedule(), { signal: ctx.signal });
    ctx.win.addEventListener(
      'offline',
      () => {
        if (this.current)
          pauseTiming(this.current.timing, Date.now(), tr('网络离线，等待本轮继续'));
        this.display();
      },
      { signal: ctx.signal },
    );
    const stopObserving = observeTurnRequests(
      ctx.win,
      ctx.signal,
      (event) => {
        const frame = this.frame();
        this.ledger.observeRequest(event, frame);
        this.record(frame, event.at, false);
      },
      (message) => ctx.report('reading.response', message),
    );
    ctx.onCleanup(() => {
      stopObserving();
      observer.disconnect();
      ctx.win.clearInterval(this.ticker);
      ctx.win.clearTimeout(this.pending);
    });
    ctx.diagnose('reading.response', null, tr('尚未观察到启用本功能后发起的回复。'));
  }

  private frame(): ReadingFrame {
    const r = this.current;
    const already =
      r && r.timing.outputAt !== null && r.turnKey === this.last?.turnKey ? this.last.turn : null;
    return readReadingFrame(this.ctx.doc, already);
  }

  private onMutation(records: MutationRecord[]): void {
    if (isDots(this.ctx.doc)) this.dots.scan();
    if (!this.ledger.hasReplies) return;
    if (
      this.current?.timing.ended &&
      this.view.host.isConnected &&
      this.path === this.ctx.doc.location.pathname &&
      !records.some((r) => r.attributeName === ACTIVE_PAGE_ATTRIBUTE)
    )
      return;
    this.changed ||= changedWithinTurn(records, this.last?.turn ?? null);
    this.schedule(
      records.some((r) => r.type === 'attributes' && r.attributeName === TURN_STATE_ATTRIBUTE),
    );
  }

  private schedule(urgent = false): void {
    if (!this.ledger.hasReplies || this.pending || this.immediate) return;
    if (!urgent && this.current?.timing.outputAt != null) {
      // 长回复的增量可能每帧出现；首次输出已记录后，只合并重复的正文更新。
      this.pending = this.ctx.win.setTimeout(() => this.scan(), 90);
    } else {
      this.immediate = true;
      this.ctx.win.queueMicrotask(() => this.scan());
    }
  }

  private scan(): void {
    this.ctx.win.clearTimeout(this.pending);
    this.pending = 0;
    this.immediate = false;
    if (this.ctx.signal.aborted || !this.ledger.hasReplies) return;
    this.record(this.frame(), Date.now(), this.changed);
    this.changed = false;
  }

  private record(frame: ReadingFrame, at: number, mutated: boolean): void {
    this.current = this.ledger.observePage(frame, at, mutated && frame.turn === this.last?.turn);
    this.last = frame;
    this.path = this.ctx.doc.location.pathname;
    if (this.current?.timing.ended?.reason === 'complete')
      this.ctx.diagnose('reading.response', true, tr('本轮的完成标记与页面最终状态一致。'));
    this.display();
  }

  private display(): void {
    const { ctx, current } = this;
    const now = Date.now();
    // 长时间安静但仍有原生 Stop 可以是正常思考。只在连接已结束或原生忙态消失后启动这个兜底。
    if (
      !ctx.doc.hidden &&
      current &&
      !current.timing.ended &&
      !current.timing.waiting &&
      now - current.timing.lastActivityAt >= 90_000 &&
      (current.stream.ended || !this.last?.busy)
    ) {
      pauseTiming(current.timing, now, tr('等待本轮的新进展'));
      ctx.diagnose(
        'reading.response',
        null,
        tr('暂时无法核实整轮结束。页面有新进展后会恢复原来的计时。'),
      );
    }
    const animate =
      !!current && !ctx.doc.hidden && !current.timing.waiting && !current.timing.ended;
    if (animate && !this.ticker) this.ticker = ctx.win.setInterval(() => this.display(), 250);
    else if (!animate && this.ticker) {
      ctx.win.clearInterval(this.ticker);
      this.ticker = 0;
    }
    // 后台标签保留传输与 DOM 观察。只有可见的时钟需要每秒刷新数字。
    if (!ctx.doc.hidden) this.view.update(current, now);
  }
}

const timer: Feature = {
  id: 'response-timer',
  name: tr('响应计时与生图进度'),
  description: tr(
    '记录本轮首次思考、首次输出和整轮耗时。生成图片时显示官网给出的进度。Dot 的每条回复旁边写上从点发送起用了多久。',
  ),
  start(ctx) {
    addStyle(ctx, compactComposerInset);
    new ResponseTimer(ctx).start();
  },
};
export default timer;
