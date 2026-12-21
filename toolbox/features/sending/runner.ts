import type { FeatureContext } from '../../core/feature.ts';
import { inTextChat, readSelectedModel } from '../../site/models.ts';
import { activeConversation, composer, editor } from '../../site/page.ts';
import { actionButton, readSendState, type SendAction } from '../../site/sending.ts';
import { plainDraft, replaceDraft } from '../../site/sending/draft.ts';
import { clickSubmit } from '../../site/sending/submit-gesture.ts';
import { guardTurnRequests, type TurnObservation } from '../../site/turn-requests.ts';
import { modelSignature } from './confirmation.ts';
import type { ProGuard } from './guard.ts';
import { canSubmitFilledHead } from './queue-input.ts';
import { composerSubmission, type ConversationQueue } from './queue-state.ts';
import type { Session } from './sessions.ts';

type Kind = 'send' | 'steer';
type Attempt = NonNullable<ConversationQueue['attempt']>;

/** 填入后先等官网自己的 React 提交产生可用按钮。定时器抵达时仍先检查控件，兼容后台节流。 */
function awaitButton(
  ctx: FeatureContext,
  kind: Kind,
  valid: () => boolean,
): Promise<HTMLButtonElement | null> {
  return new Promise((resolve) => {
    const scope = composer(ctx.doc);
    if (!scope || ctx.signal.aborted) {
      resolve(null);
      return;
    }
    const watch = new ctx.win.MutationObserver(() => check(false));
    const timer = ctx.win.setTimeout(() => check(true), 2500);
    function stop(value: HTMLButtonElement | null): void {
      ctx.win.clearTimeout(timer);
      watch.disconnect();
      ctx.signal.removeEventListener('abort', abort);
      resolve(value);
    }
    function abort(): void {
      stop(null);
    }
    function check(end: boolean): void {
      if (!valid()) {
        stop(null);
        return;
      }
      const button = actionButton(ctx.doc, kind);
      if (button || end) stop(button);
    }
    watch.observe(scope, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'aria-label', 'type'],
    });
    ctx.signal.addEventListener('abort', abort, { once: true });
    check(false);
  });
}

/**
 * 队首先借用当前对话的输入框，等待官网启用发送按钮。这段时间用户仍可编辑草稿。
 * 点过按钮后，由 ConversationQueue.acknowledge 核对请求回执和轮次再移除队首。
 * 提交结果不明时保留队首并暂停，以免断线后把同一条消息发送两次。
 */
export class QueueRunner {
  private readonly ctx: FeatureContext;
  private readonly current: () => Session;
  private readonly update: () => void;
  private readonly guard: ProGuard;
  private staged: { session: Session; text: string; editor: HTMLElement } | null = null;
  private manual: { attempt: Attempt; session: Session; at: number; submitted: boolean } | null =
    null;

  constructor(ctx: FeatureContext, current: () => Session, update: () => void, guard: ProGuard) {
    this.ctx = ctx;
    this.current = current;
    this.update = update;
    this.guard = guard;
    guard.interruptPreparation = (event, action) =>
      action !== 'stop' && this.interruptSubmit(event, action);
    guard.onDictationSend = this.differentDraft;
    guardTurnRequests(ctx.win, ctx.signal, (event) => this.duplicate(event));
    const opts = { capture: true, signal: ctx.signal };
    for (const name of ['beforeinput', 'paste', 'drop', 'compositionstart']) {
      ctx.win.addEventListener(name, this.intervene, opts);
    }
    ctx.win.addEventListener(
      'keydown',
      (event) => {
        const staged = this.staged;
        if (
          staged &&
          event.key === 'Enter' &&
          !event.isComposing &&
          event.target instanceof ctx.win.Node &&
          staged.editor.contains(event.target)
        )
          this.interruptSubmit(event);
      },
      opts,
    );
  }

  /** 用户接手回填的同一队首时，两次官网操作最终也只允许派发一条新用户请求。 */
  private duplicate(event: TurnObservation): string | null {
    const manual = this.manual;
    if (
      !manual ||
      !manual.attempt.requestId ||
      manual.session.queue.paused ||
      event.mode !== 'chat' ||
      !composerSubmission(event) ||
      (event.messageId &&
        (event.messageId === manual.attempt.previousUser ||
          event.messageId === manual.attempt.previousTurn)) ||
      (event.conversationId && event.conversationId !== activeConversation(this.ctx.doc)) ||
      manual.session !== this.current()
    )
      return null;
    const pending = manual.session.queue.attempt;
    if (
      pending !== manual.attempt &&
      (pending || !manual.attempt.accepted || Date.now() - manual.at > 15_000)
    )
      return null;
    const draft = plainDraft(this.ctx.doc);
    if (draft !== '' && draft !== manual.attempt.item.text) {
      this.manual = null;
      return null;
    }
    return '这条队首的请求已经发出，请等待官网回执。';
  }

  /** 普通发送键遇到自己回填的原文，应操作眼前的原生控件，不能再把相同文字加回队列。 */
  pendingKey(event: KeyboardEvent, session: Session, force: boolean): boolean {
    const attempt = session.queue.attempt;
    if (!attempt?.clicked) return false;
    const { doc } = this.ctx;
    const draft = plainDraft(doc);
    if (draft === null && !force && actionButton(doc, 'send')) {
      this.differentDraft(session);
      return true;
    }
    if (attempt.detached || draft !== attempt.item.text) return false;
    const button = actionButton(doc, force ? 'steer' : 'send');
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat && button && !attempt.requestId) button.click();
    return true;
  }

  private readonly differentDraft = (session = this.current()): void => {
    this.manual = null;
    const attempt = session.queue.attempt;
    if (!attempt?.clicked || attempt.requestId) return;
    attempt.detached = true;
    attempt.problem = '草稿已变化，请核对先前的队首。';
  };

  private handOff(event: Event, session: Session, attempt: Attempt, action?: SendAction): boolean {
    const { doc } = this.ctx;
    if (attempt.requestId || attempt.detached || (action !== 'send' && action !== 'steer'))
      return false;
    if (!canSubmitFilledHead(doc, action, attempt.previousTurn, attempt.previousUser)) return false;
    const last = this.manual;
    if (last?.attempt === attempt && Date.now() - last.at < 1000) {
      if (event.type !== 'submit' || last.submitted) return false;
      last.submitted = true;
      return true;
    }
    if (event.type !== 'click' && event.type !== 'submit') return false;
    // 旧程序点击没有产生用户请求。当前手势重新走官网表单和当前档位的 Pro 确认。
    this.guard.settled(attempt.kind, true);
    attempt.kind = action;
    this.manual = { attempt, session, at: Date.now(), submitted: event.type === 'submit' };
    return true;
  }

  private interruptSubmit(event: Event, action?: SendAction): boolean {
    const { ctx } = this;
    const staged = this.staged;
    const session = staged?.session ?? this.current();
    const attempt = session.queue.attempt;
    if (!attempt) {
      this.manual = null;
      return false;
    }
    if (attempt.clicked) {
      const draft = plainDraft(ctx.doc);
      if (draft !== attempt.item.text) {
        // 已回填的文字被替换或加上附件。别把随后发出的独立草稿认作纯文本队首。
        if (draft !== '') this.differentDraft(session);
        return false;
      }
      if (this.handOff(event, session, attempt, action)) return false;
    }
    if (!staged && !attempt.clicked) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (staged) this.cancel(session, '检测到手动提交，已撤回准备中的队首。');
    else
      ctx.notify(
        attempt.requestId ? '队首请求已发出，正在等待官网回执。' : '请核对当前轮次和官网发送按钮。',
      );
    return true;
  }

  private readonly intervene = (event: Event): void => {
    if (
      this.manual &&
      event.isTrusted &&
      event.target instanceof this.ctx.win.Node &&
      editor(this.ctx.doc)?.contains(event.target)
    )
      this.manual = null;
    const staged = this.staged;
    if (
      !event.isTrusted ||
      !staged ||
      staged.session.queue.attempt?.clicked ||
      !(event.target instanceof this.ctx.win.Node) ||
      !staged.editor.contains(event.target)
    )
      return;
    this.cancel(staged.session, '检测到新的输入，队列已暂停。');
  };

  private cancel(session: Session, reason: string): void {
    const staged = this.staged;
    this.staged = null;
    // 点击发送之前，只能撤回队列填在原输入框里、内容仍未改动的文字，避免抹掉用户随后编辑的草稿。
    if (
      staged?.session === session &&
      !session.queue.attempt?.clicked &&
      editor(this.ctx.doc) === staged.editor &&
      plainDraft(this.ctx.doc) === staged.text
    ) {
      replaceDraft(this.ctx.doc, staged.text, '');
    }
    session.queue.cancelPreparation(reason);
    this.update();
  }

  async send(session: Session, kind: Kind, byQueue = false): Promise<void> {
    const { ctx } = this;
    const { doc } = ctx;
    const { queue } = session;
    const original = readSendState(doc);
    const field = editor(doc);
    if (
      session !== this.current() ||
      !field ||
      !this.allowedContext(kind, original.busy) ||
      plainDraft(doc) !== ''
    )
      return;
    const head = queue.begin(kind, original.turnKey, original.userId);
    const attempt = queue.attempt;
    if (!head || !attempt) return;
    const route = ctx.win.location.pathname;
    const baseValid = () =>
      !ctx.signal.aborted &&
      ctx.settings.get('sending.queueEnabled', true) &&
      queue.attempt === attempt &&
      !queue.paused &&
      this.current() === session &&
      ctx.win.location.pathname === route &&
      editor(doc) === field &&
      inTextChat(doc);
    const stageValid = () => {
      const state = readSendState(doc);
      return (
        baseValid() && state.turnKey === original.turnKey && this.allowedContext(kind, state.busy)
      );
    };
    try {
      if (!(await this.guard.approve(kind, () => stageValid() && plainDraft(doc) === ''))) {
        this.cancel(session, '本次发送已取消，队首已保留。');
        return;
      }
      const model = modelSignature(readSelectedModel(doc));
      if (!stageValid() || !replaceDraft(doc, '', head.text)) {
        this.cancel(session, '输入框、档位或轮次已变化，请核对草稿和队首。');
        return;
      }
      this.staged = { session, text: head.text, editor: field };
      const ready = () =>
        stageValid() &&
        plainDraft(doc) === head.text &&
        modelSignature(readSelectedModel(doc)) === model;
      const button = await awaitButton(ctx, kind, ready);
      if (!button || !ready()) {
        this.missingButton(session, kind);
        return;
      }
      this.staged = null;
      attempt.clicked = true;
      ctx.diagnose('官网发送控件', true, '已识别活动输入框的原生控件。');
      if (!clickSubmit(doc, byQueue, () => this.guard.replayButton(button, kind))) {
        attempt.clicked = false;
        this.staged = { session, editor: field, text: head.text };
        this.cancel(session, '提交前官网按钮已失效，队首已保留。');
      }
    } catch (error) {
      ctx.report('队列发送', String(error));
      if (attempt.clicked) attempt.problem = '提交结果不明，请核对官网。';
      else this.cancel(session, '未能完成准备，请核对草稿。');
    } finally {
      this.update();
    }
  }

  private missingButton(session: Session, kind: Kind): void {
    const steer = kind === 'steer';
    const reason = steer
      ? '当前模型没有明确的原生插话入口。'
      : '未能确认发送按钮或草稿已变化，队首已保留。';
    const file = steer ? 'site/sending/native-mode.ts' : 'site/sending.ts';
    this.ctx.diagnose('官网发送控件', steer ? null : false, reason + '维护位置为 ' + file + '。');
    this.cancel(session, reason);
  }

  private allowedContext(kind: Kind, busy: boolean): boolean {
    return kind === 'steer' ? busy : !busy;
  }
}
