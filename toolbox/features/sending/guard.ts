import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { usesSendShortcut } from './keys.ts';
import {
  backgroundButton,
  DICTATION_CONTROLS,
  isDictationEnd,
  isDictationSend,
} from '../../site/input/controls.ts';
import { composerKeyAction } from '../../site/input/keymap.ts';
import { onComposerKey } from '../../site/input/composer-keys.ts';
import { inTextChat, readSelectedModel } from '../../site/models.ts';
import { composer, editor } from '../../site/page.ts';
import {
  actionButton,
  actionOfButton,
  submitButtonForEvent,
  usable,
  type SendAction,
} from '../../site/sending.ts';
import { guardTurnRequests, type TurnObservation } from '../../site/turn-requests.ts';
import { plainDraft, replaceDraft } from '../../site/sending/draft.ts';
import {
  approvalButton,
  acceptReplaySubmit,
  approvalTarget,
  askApproval,
  permitOwner,
  needsProApproval,
  requiresApproval,
  type Replay,
  type RunningModel,
} from './confirmation.ts';
import { SendPermit } from './permit.ts';

function consume(event: Event): void {
  event.preventDefault();
  event.stopImmediatePropagation();
}

/** click、表单、实际发送键共用一次许可。官网内部的异步提交只能消费同表单的一个 submit。 */
export class ProGuard {
  interruptPreparation?: (event: Event, action: SendAction) => boolean;
  onDictationSend?: () => void;
  private replay: Replay | null = null;
  private replaying = false;
  private pendingRecording: Element | null = null;
  private dialog = false;
  private readonly permit = new SendPermit();
  private nextApproved: SendAction | null = null;
  private recentDraft: { path: string; field: HTMLElement; text: string; at: number } | null = null;
  private readonly ctx: FeatureContext;
  private readonly running: () => RunningModel | null;
  private readonly onStop: () => void;

  constructor(ctx: FeatureContext, running: () => RunningModel | null, onStop: () => void) {
    this.ctx = ctx;
    this.running = running;
    this.onStop = onStop;
    const options = { capture: true, signal: ctx.signal };
    ctx.win.addEventListener('click', this.click, options);
    ctx.win.addEventListener('submit', this.submit, options);
    onComposerKey(ctx.doc, 'confirm', ctx.signal, this.keydown);
    ctx.win.addEventListener(
      'beforeinput',
      (event) => {
        // 原生发送进行准备时，用户开始另一条输入属于新的意图，不能继承上一条尚未消费的许可。
        if (
          event.isTrusted &&
          event.inputType.startsWith('insert') &&
          !this.replaying &&
          event.target instanceof ctx.win.Node &&
          editor(ctx.doc)?.contains(event.target)
        )
          this.permit.revoke();
      },
      options,
    );
    guardTurnRequests(ctx.win, ctx.signal, (event) => this.enforceNetwork(event));
  }

  get confirming(): boolean {
    return this.dialog;
  }

  private mustAsk(action: SendAction): boolean {
    const { doc, settings } = this.ctx;
    return (
      settings.get('sending.confirmPro', true) &&
      inTextChat(doc) &&
      requiresApproval(action, readSelectedModel(doc), this.running())
    );
  }

  private modelForAction(action: SendAction) {
    return approvalTarget(action, readSelectedModel(this.ctx.doc), this.running());
  }

  async approve(action: SendAction, stillCurrent: () => boolean): Promise<boolean> {
    this.nextApproved = null;
    if (!this.mustAsk(action)) return stillCurrent();
    if (this.dialog) return false;
    this.dialog = true;
    try {
      const { doc, signal } = this.ctx;
      const original = this.modelForAction(action);
      const choice = await askApproval(doc, signal, action, original.label);
      if (signal.aborted || choice === 'cancel' || !stillCurrent()) return false;
      if (this.modelForAction(action).signature !== original.signature) return false;
      this.nextApproved = action;
      return true;
    } finally {
      this.dialog = false;
    }
  }

  /** 只有经过最终现场复核的原生控件才能点。普通编程 click 也仍须经过窗口的确认监听。 */
  replayButton(
    button: HTMLButtonElement,
    action: SendAction,
    recording: Element | null = null,
  ): boolean {
    const { doc } = this.ctx;
    const form = composer(doc);
    if (!form || !usable(button)) return false;
    if (!form.contains(button) && button.form !== form && backgroundButton(doc) !== button)
      return false;
    if (this.nextApproved === action) {
      this.permit.issue(
        action,
        this.ctx.win.location.pathname,
        this.modelForAction(action).signature,
        Date.now(),
        permitOwner(doc, form, recording),
      );
    }
    this.nextApproved = null;
    const draft = this.draft();
    this.replay = {
      form,
      button,
      kind: action,
      recording,
      draft,
      at: Date.now(),
      submitted: false,
    };
    this.replaying = true;
    try {
      if (recording) this.onDictationSend?.();
      button.click();
    } finally {
      this.replaying = false;
    }
    if (action === 'stop') this.onStop();
    return true;
  }

  /** 请求结束或被本地核验拦下，下一次手势重新核对许可、草稿和轮次。 */
  settled(kind: 'send' | 'steer' | 'stop', blocked = false, requestId?: string): void {
    if (requestId && this.replay?.requestId !== requestId) return;
    if (blocked) this.permit.revoke();
    if (kind === this.replay?.kind || (kind === 'send' && this.replay?.kind === 'background'))
      this.replay = null;
  }

  dispatched(kind: 'send' | 'steer' | 'stop', requestId: string): void {
    const replay = this.replay;
    if (replay && (replay.kind === kind || (kind === 'send' && replay.kind === 'background')))
      replay.requestId ??= requestId;
    this.permit.dispatched(kind);
    if (kind !== 'stop') this.recentDraft = null;
  }

  private rememberDraft(): void {
    const { doc, win } = this.ctx;
    const field = editor(doc);
    if (!field) return;
    // 只在出现发送意图时取一次快照；长草稿中的每次按键都不应触发全文解析。
    const content = plainDraft(doc);
    this.recentDraft = content
      ? { path: win.location.pathname, field, text: content, at: Date.now() }
      : null;
  }

  private enforceNetwork(event: TurnObservation): string | null {
    const { doc, win, settings } = this.ctx;
    if (event.kind !== 'send' && event.kind !== 'steer' && event.kind !== 'stop') return null;
    if (
      event.internalContinuation ||
      !settings.get('sending.confirmPro', true) ||
      event.mode === 'live' ||
      !inTextChat(doc)
    )
      return null;
    // 请求体写明的模型和强度最可靠，优先于输入框显示的选择。
    const usesPro = needsProApproval(event.model, event.effort);
    // 行内编辑由官网决定模型。页底暂未就绪时，已明确使用普通模型的编辑也能直接提交。
    if (event.origin === 'message-edit' && event.model && !usesPro) return null;
    if (!usesPro && !this.mustAsk(event.kind)) return null;
    if (
      this.permit.allows(
        event.kind,
        win.location.pathname,
        this.modelForAction(event.kind).signature,
        Date.now(),
      )
    )
      return null;
    const message = tr('这次 Pro 操作尚未确认，请使用输入框的原生按钮重新确认。');
    this.ctx.notify(message);
    const draft = this.recentDraft;
    if (event.kind !== 'stop' && draft && Date.now() - draft.at < 5_000) {
      win.setTimeout(() => {
        if (
          !this.ctx.signal.aborted &&
          draft.path === win.location.pathname &&
          editor(doc) === draft.field &&
          plainDraft(doc) === ''
        )
          replaceDraft(doc, '', draft.text);
      }, 0);
    }
    return message;
  }

  private draft(): string {
    return editor(this.ctx.doc)?.textContent ?? '';
  }
  private protect(
    event: Event,
    button: HTMLButtonElement,
    action: SendAction,
    recording: Element | null = null,
  ): void {
    if (!recording && this.interruptPreparation?.(event, action)) return;
    if (!this.mustAsk(action)) {
      if (action === 'stop') this.onStop();
      if (recording) this.onDictationSend?.();
      return;
    }
    consume(event);
    if (this.dialog) return;
    if (action !== 'stop' && !recording) this.rememberDraft();
    const { doc } = this.ctx;
    const target = approvalButton(doc, button, action, recording);
    if (target.waiting(this.replay)) {
      this.ctx.notify(tr('正在等待上一次操作的官网回执。'));
      return;
    }
    this.pendingRecording = recording;
    const current = () =>
      !recording || recording === this.pendingRecording ? target.current() : null;
    void this.approve(action, () => !!current())
      .then((ok) => {
        const confirmed = ok && current();
        this.pendingRecording = null;
        if (confirmed) this.replayButton(confirmed, action, recording);
      })
      .catch((error: unknown) => this.ctx.report(tr('Pro 确认'), String(error)));
  }

  private readonly click = (event: MouseEvent): void => {
    const { doc, win } = this.ctx;
    if (event.button !== 0 || !(event.target instanceof win.Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button');
    if (!button) return;
    const recording = button.closest(DICTATION_CONTROLS);
    if (recording && !isDictationSend(doc, button, recording)) {
      if (isDictationEnd(button)) {
        if (this.pendingRecording === recording) this.pendingRecording = null;
        if (this.replay?.recording === recording) this.settled('send', true);
      }
      return;
    }
    const action = recording
      ? 'send'
      : (actionOfButton(doc, button) ?? (backgroundButton(doc) === button ? 'background' : null));
    if (!action || (this.replaying && this.replay?.button === button) || !usable(button)) return;
    this.protect(event, button, action, recording);
  };

  private readonly submit = (event: SubmitEvent): void => {
    const form = composer(this.ctx.doc);
    if (!form || event.target !== form) return;
    if (acceptReplaySubmit(this.ctx.doc, event, this.replay, this.replaying)) return;
    const button = submitButtonForEvent(this.ctx.doc, event);
    if (button) this.protect(event, button, actionOfButton(this.ctx.doc, button) ?? 'send');
  };

  private readonly keydown = (event: KeyboardEvent): void => {
    const { doc, win } = this.ctx;
    if (
      event.isComposing ||
      event.defaultPrevented ||
      !(event.target instanceof win.Node) ||
      !editor(doc)?.contains(event.target)
    )
      return;
    let chord = composerKeyAction(doc, event);
    if (chord === 'unknown' && event.key === 'Enter' && this.mustAsk('send')) {
      this.rememberDraft();
      if (usesSendShortcut(this.ctx, event)) chord = 'send';
    }
    if (chord !== 'send' && chord !== 'background') return;
    const button =
      chord === 'send'
        ? (actionButton(doc, 'steer') ?? actionButton(doc, 'send'))
        : backgroundButton(doc);
    if (!button) return;
    this.protect(
      event,
      button,
      chord === 'background' ? chord : (actionOfButton(doc, button) ?? 'send'),
    );
  };
}
