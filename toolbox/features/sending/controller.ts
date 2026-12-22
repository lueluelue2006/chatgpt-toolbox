import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { inTextChat } from '../../site/models.ts';
import { activeConversation } from '../../site/page.ts';
import {
  actionButton,
  availableComposerSubmission,
  readSendState,
  type SendState,
} from '../../site/sending.ts';
import { plainDraft, replaceDraft } from '../../site/sending/draft.ts';
import { observeTurnRequests } from '../../site/turn-requests.ts';
import { ProGuard } from './guard.ts';
import { delivery } from './delivery.ts';
import { onQueueInput, type QueueIntent } from './queue-input.ts';
import { QueuePanel } from './queue-panel.ts';
import { QueueRunner } from './runner.ts';
import { sessionsFor, type Sessions, type Session } from './sessions.ts';

/** 状态只在本标签页存续。队列等待期间会跟踪官网渲染；没有队列和活动请求时跳过页面扫描。 */
export class SendingController {
  private readonly ctx: FeatureContext;
  private readonly sessions: Sessions;
  private readonly guard: ProGuard;
  private readonly runner: QueueRunner;
  private readonly panel: QueuePanel;
  private timer: number | null = null;
  private checking = false;
  private recheck: number | null = null;
  private lastPath = '';
  private readonly pendingAt = new WeakMap<object, number>();

  constructor(ctx: FeatureContext) {
    this.ctx = ctx;
    this.sessions = sessionsFor(ctx.doc);
    // 排队是本地编辑。忙时的排队组合先于 Pro 的“实际发送”流程判定。
    onQueueInput(ctx, this.handleInput);
    this.guard = new ProGuard(
      ctx,
      () => this.sessions.current().run.running,
      () => {
        const session = this.sessions.current();
        session.run.stopped = true;
        if (session.queue.items.length) session.queue.paused = tr('已请求停止，请核对后继续。');
        this.schedule();
      },
    );
    this.runner = new QueueRunner(ctx, () => this.sessions.current(), this.schedule, this.guard);
    this.panel = new QueuePanel(ctx, {
      current: (queue) =>
        !ctx.signal.aborted && inTextChat(ctx.doc) && this.sessions.current().queue === queue,
      changed: this.schedule,
      send: () => this.manual(),
      enqueue: (event) => this.handleInput(event, 'enqueue'),
    });
    this.listen();
    ctx.onCleanup(ctx.settings.watch<boolean>('sending.queueEnabled', () => this.schedule()));
    ctx.onCleanup(() => this.sessions.suspend());
    ctx.diagnose(
      tr('回复完成'),
      null,
      tr('发出一条消息并等它回复完后可检验 · site/sending/completion.ts'),
    );
    this.schedule();
  }

  private listen(): void {
    const { ctx } = this;
    const options = { signal: ctx.signal };
    const wake = () => {
      if (this.checking || this.lastPath !== ctx.win.location.pathname) this.schedule();
    };
    const observer = new ctx.win.MutationObserver(wake);
    observer.observe(ctx.doc, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        'data-talvt-turn-state',
        'data-turn-key',
        'data-app-shell-active-page',
        'disabled',
        'aria-label',
        'src',
      ],
    });
    for (const name of ['popstate', 'hashchange', 'pageshow', 'online'])
      ctx.win.addEventListener(name, this.schedule, options);
    for (const name of ['input', 'paste', 'drop', 'compositionend'])
      ctx.doc.addEventListener(name, this.schedule, { ...options, capture: true });
    for (const name of ['focusin', 'focusout', 'visibilitychange', 'load'])
      ctx.doc.addEventListener(name, wake, { ...options, capture: true });
    observeTurnRequests(
      ctx.win,
      ctx.signal,
      (event) => {
        if (event.kind === 'prepare' || event.internalContinuation) return;
        const state = readSendState(ctx.doc);
        this.sessions.observe(event, state);
        if (event.origin === 'message-edit') {
          this.schedule();
          return;
        }
        if (
          event.phase === 'dispatch' &&
          (event.kind === 'send' || event.kind === 'steer' || event.kind === 'stop')
        ) {
          this.guard.dispatched(event.kind, event.requestId);
        }
        if (
          ['send', 'steer', 'stop'].includes(event.kind) &&
          (event.phase === 'response' || event.phase === 'network-error')
        ) {
          this.guard.settled(event.kind as 'send' | 'steer' | 'stop', false, event.requestId);
        }
        this.checking = true;
        this.schedule();
      },
      (error) => ctx.report(tr('官网发送状态'), error),
      {
        blocked: (event, reason) => {
          if (event.origin === 'message-edit' || event.internalContinuation) return;
          if (event.kind !== 'send' && event.kind !== 'steer' && event.kind !== 'stop') return;
          if (event.conversationId && event.conversationId !== activeConversation(ctx.doc)) return;
          this.guard.settled(event.kind, true);
          this.sessions.current().queue.blocked(event, reason);
          this.schedule();
        },
      },
    );
    ctx.onCleanup(() => {
      observer.disconnect();
      if (this.timer !== null) ctx.win.clearTimeout(this.timer);
      if (this.recheck !== null) ctx.win.clearTimeout(this.recheck);
    });
  }

  private readonly schedule = (): void => {
    if (this.timer !== null || this.ctx.signal.aborted) return;
    // 隐藏标签页的 rAF 会完全停掉。队列可以在 Chrome 仍允许运行的后台页面继续。
    this.timer = this.ctx.win.setTimeout(() => {
      this.timer = null;
      try {
        this.refresh();
      } catch (error) {
        this.ctx.report(tr('消息队列'), String(error));
      }
    }, 32);
  };

  private refresh(): void {
    const { doc } = this.ctx;
    if (this.recheck !== null) this.ctx.win.clearTimeout(this.recheck);
    this.recheck = null;
    this.lastPath = this.ctx.win.location.pathname;
    if (!inTextChat(doc)) {
      this.panel.hide();
      this.checking = false;
      return;
    }
    const state = readSendState(doc);
    const session = this.sessions.current(state);
    const { queue, run } = session;
    run.sample(state);
    if (queue.items.length && !queue.anchor && run.turn && state.turnKey === run.turn)
      queue.anchor = run.turn;
    if (queue.attempt?.clicked) this.trackReceipt(session);
    this.checking =
      this.sessions.awaitingQueue ||
      this.panel.hasUndo(queue) ||
      !!queue.items.length ||
      (!!run.requestId && !run.turn && !run.stopped && !run.failed && !run.ended);
    // 官网可能只提交 React 状态，最后一次 DOM 变更先于最终答复。复查只读取现场，绝不用超时判定完成。
    if (this.sessions.awaitingQueue || (queue.items.length && !queue.paused && !queue.editing))
      this.recheck = this.ctx.win.setTimeout(this.schedule, 1000);
    const offer =
      this.ctx.settings.get('sending.queueEnabled', true) &&
      !queue.attempt &&
      !queue.editing &&
      (!!queue.items.length || run.activeForInput(state)) &&
      !!plainDraft(doc)?.trim();
    if (!queue.items.length) {
      this.panel.show(queue, { status: tr('本轮回复后发送'), action: 'wait' }, offer);
      this.checking ||= offer;
      return;
    }
    const next = delivery(this.ctx, session, state, this.guard.confirming);
    this.panel.show(queue, next, offer);
    if (next.action === 'ready') void this.runner.send(session, 'send', true);
  }

  private trackReceipt(session: Session): void {
    const { queue } = session;
    const attempt = queue.attempt;
    if (!attempt) return;
    if (
      attempt.accepted &&
      queue.acknowledge(readSendState(this.ctx.doc, { includeUserText: true }))
    )
      return;
    if (!this.pendingAt.has(attempt)) {
      this.pendingAt.set(attempt, Date.now());
      const timer = this.ctx.win.setTimeout(() => {
        this.ctx.signal.removeEventListener('abort', cleanup);
        this.schedule();
      }, 16_000);
      const cleanup = () => this.ctx.win.clearTimeout(timer);
      this.ctx.signal.addEventListener('abort', cleanup, { once: true });
    } else if (
      Date.now() - (this.pendingAt.get(attempt) ?? Date.now()) > 15_000 &&
      !attempt.problem
    ) {
      attempt.problem = tr('请核对消息是否已发出');
    }
  }

  private manual(): void {
    const { doc } = this.ctx;
    const state = readSendState(doc);
    const session = this.sessions.current(state);
    const { queue } = session;
    if (!queue.items.length) return;
    const next = delivery(this.ctx, session, state, this.guard.confirming);
    if (next.action === 'wait') {
      this.ctx.notify(next.status);
      return;
    }
    queue.paused = '';
    queue.anchor = state.turnKey;
    void this.runner.send(session, 'send');
    this.schedule();
  }

  private readonly handleInput = (event: KeyboardEvent | MouseEvent, intent: QueueIntent): void => {
    const { ctx } = this;
    if (
      event.defaultPrevented ||
      !ctx.settings.get('sending.queueEnabled', true) ||
      !inTextChat(ctx.doc)
    )
      return;
    const state = readSendState(ctx.doc);
    const session = this.sessions.current(state);
    session.run.sample(state);
    const busy = session.run.activeForInput(state);
    const queued = session.queue.items.length > 0;
    // 正在回复时，⌘Enter 和面板上的“加入队列”都只入队。先于回填接手处理，避免把队首误当作插话。
    if (intent === 'enqueue' || ('key' in event && busy && intent === 'submit')) {
      if (!busy && !queued) return;
      if (!('key' in event) && session.queue.attempt) return;
      const draft = plainDraft(ctx.doc);
      if (intent === 'enqueue' && !draft?.trim()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if ('repeat' in event && event.repeat) return;
      if (draft?.trim()) this.enqueue(session, state, draft);
      else if (draft === null) ctx.notify(tr('队列只接收纯文本，这份草稿和附件保留在输入框。'));
      this.schedule();
      return;
    }
    const force = intent === 'steer';
    if ('key' in event && this.runner.pendingKey(event, session, force)) return;
    if (
      event.type === 'click' &&
      busy &&
      (!queued || session.queue.paused) &&
      !session.queue.attempt &&
      availableComposerSubmission(ctx.doc)
    )
      return;
    if (!busy && (!queued || session.queue.paused)) return;
    if (force && !busy) return;
    const draft = plainDraft(ctx.doc);
    if (event.type === 'click' && (session.queue.attempt || !draft?.trim())) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if ('repeat' in event && event.repeat) return;
    if (force) this.steer(session, draft);
    else if (draft?.trim()) this.enqueue(session, state, draft);
    else if (draft === null) ctx.notify(tr('队列只接收纯文本，这份草稿和附件保留在输入框。'));
    else if (!busy && queued) this.manual();
    this.schedule();
  };

  private enqueue(session: Session, state: SendState, draft: string): void {
    const { doc } = this.ctx;
    const queue = session.queue;
    if (queue.attempt?.item.text === draft) {
      this.ctx.notify(tr('官网尚未确认这条队首，请先核对队列。'));
      return;
    }
    const clean = replaceDraft(doc, draft, '');
    if (!clean && plainDraft(doc) === draft) {
      this.ctx.notify(tr('官网未清空草稿，本次尚未入队。'));
      return;
    }
    queue.add(draft, queue.items.length ? queue.anchor : session.run.anchorForQueue(state));
    if (!clean) queue.paused = tr('原始文字已留在队列，请核对输入框后继续。');
  }

  private steer(session: Session, draft: string | null): void {
    const { ctx } = this;
    if (draft?.trim() || draft === null) {
      const button = actionButton(ctx.doc, 'steer');
      if (button) button.click();
      else ctx.notify(tr('官网当前没有明确的插话入口，草稿已保留。'));
    } else if (session.queue.items.length && !session.queue.attempt && !session.queue.editing) {
      session.queue.paused = '';
      void this.runner.send(session, 'steer');
    } else ctx.notify(tr('输入草稿或先加入一条待发消息。'));
  }
}
