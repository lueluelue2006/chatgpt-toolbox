// 发送、计时与队列共用同一份官网观察。虚拟列表会卸载末轮，调用方应同时核对轮次标识与传输回执。
import { composer, USER_BUBBLE_SELECTOR, USER_UNIT_SELECTOR } from './page.ts';
import { timelineTail, type TimelineTail } from './timeline-tail.ts';
import { loadedGeneratedImage } from './images/photos.ts';
import { nativeSubmissionMode, type SubmissionMode } from './sending/native-mode.ts';

export type SendAction = 'send' | 'steer' | 'stop' | 'background';

const STOP =
  /^(?:stop(?: (?:generating|streaming|response|responding))?|停止(?:生成|回复|响应)?)$/iu;
const STEER = /^(?:steer(?: (?:turn|response))?|guide (?:the )?response|插话|引导(?:当前)?回复)$/iu;
const BACKGROUND =
  /^(?:send(?: message)? in (?:the )?background|background send|(?:在)?后台发送(?:消息)?)$/iu;
const SEND = /^(?:send(?: message| prompt)?|submit|发送(?:消息|提示词)?)$/iu;
const TURN_STATE = '[data-talvt-turn-state]';

/** 可见按钮的读屏名称优先。正文里的“Stop”或其它页面里隐藏的控件没有发送权限。 */
function label(button: HTMLButtonElement): string {
  return (button.getAttribute('aria-label') || button.title || button.textContent || '').trim();
}

export function usable(button: HTMLButtonElement | null): button is HTMLButtonElement {
  return (
    !!button &&
    button.isConnected &&
    !button.disabled &&
    button.getAttribute('aria-disabled') !== 'true' &&
    !button.closest('[hidden],[inert],[aria-hidden="true"]') &&
    button.checkVisibility()
  );
}

export function actionOfButton(doc: Document, button: HTMLButtonElement): SendAction | null {
  const form = composer(doc);
  if (!form || !(form.contains(button) || button.form === form)) return null;
  return classify(button, () => nativeSubmissionMode(doc));
}

/** 同一个 submit 可以在官网内部切成插话。用户点击呈现为“发送”的按钮时，队列按外观解释意图。 */
export function isComposerSendButton(doc: Document, button: HTMLButtonElement): boolean {
  const form = composer(doc);
  return (
    !!form && button.form === form && classify(button, () => null) === 'send' && usable(button)
  );
}

function classify(button: HTMLButtonElement, mode: () => SubmissionMode | null): SendAction | null {
  const name = label(button);
  if (STOP.test(name)) return 'stop';
  if (STEER.test(name)) return 'steer';
  if (BACKGROUND.test(name)) return 'background';
  if (button.getAttribute('type') !== 'submit' || (!SEND.test(name) && name !== '')) return null;
  return mode()?.steer ? 'steer' : 'send';
}

export function actionButton(
  doc: Document,
  wanted: SendAction,
  knownMode?: SubmissionMode | null,
): HTMLButtonElement | null {
  const form = composer(doc);
  if (!form) return null;
  let mode = knownMode;
  const readMode = () => {
    if (mode === undefined) mode = nativeSubmissionMode(doc);
    return mode;
  };
  for (const button of form.querySelectorAll<HTMLButtonElement>('button')) {
    if (classify(button, readMode) === wanted && usable(button)) return button;
  }
  return null;
}

/** submit 的 target 是表单。工具调用间隙同一个蓝箭头可以代表插话，须按实际触发提交的
 * 按钮解释；键盘直接提交且没有 submitter 时，才查当前表单提供的操作。 */
export function submitButtonForEvent(doc: Document, event: Event): HTMLButtonElement | null {
  const form = composer(doc);
  if (!form || event.type !== 'submit' || event.target !== form) return null;
  const button = (event as SubmitEvent).submitter;
  if (button instanceof doc.defaultView!.HTMLButtonElement && button.form === form) return button;
  return actionButton(doc, 'steer') ?? actionButton(doc, 'send');
}

/** 时间线仍在运行时，以当前表单真正开放的前台提交入口为准。 */
export function availableComposerSubmission(doc: Document): HTMLButtonElement | null {
  const mode = nativeSubmissionMode(doc);
  if (!mode || mode.submitBlocked || (mode.busy && !mode.steer)) return null;
  return actionButton(doc, mode.steer ? 'steer' : 'send', mode);
}

function stateOf(turn: HTMLElement | undefined): string | null {
  return (
    turn?.getAttribute('data-talvt-turn-state') ??
    turn?.querySelector(TURN_STATE)?.getAttribute('data-talvt-turn-state') ??
    null
  );
}

export interface SendState {
  readonly busy: boolean;
  readonly complete: boolean;
  readonly failed: boolean;
  readonly turnKey: string | null;
  readonly userId: string | null;
  readonly userText: string | null;
  readonly imageReady: boolean;
  /** 官网已提交的末轮和当前输入框共同确认的阶段，供中途接手的队列认领这一轮。 */
  readonly nativeReply?: 'responding' | 'complete';
}

export function readSendState(
  doc: Document,
  options?: { includeUserText?: boolean; tail?: TimelineTail },
): SendState {
  const tail = options?.tail ?? timelineTail(doc, options?.includeUserText);
  const last = tail.element;
  const state = tail.state ?? stateOf(last);
  const unit = last?.matches(USER_UNIT_SELECTOR) ? last : last?.querySelector(USER_UNIT_SELECTOR);
  const bubble = options?.includeUserText
    ? last?.querySelector<HTMLElement>(USER_BUBBLE_SELECTOR)
    : null;
  // search-unit-key 描述可检索单元，带有“轮次:序号:user”。精确的用户消息 ID 在独立属性中。
  const rawId = tail.userId ?? unit?.getAttribute('data-chatgpt-search-message-ids') ?? '';
  const mode = nativeSubmissionMode(doc);
  const turnBusy = ['running', 'pending', 'streaming', 'in_progress'].includes(state ?? '');
  const stillResponding = turnBusy || (tail.finalAnswer && mode?.streamingReply);
  return {
    nativeReply: stillResponding
      ? 'responding'
      : tail.finalAnswer && mode && !mode.busy
        ? 'complete'
        : undefined,
    busy:
      mode?.busy === true ||
      !!actionButton(doc, 'stop', mode) ||
      !!actionButton(doc, 'steer', mode) ||
      turnBusy,
    complete: state === 'complete',
    failed: ['failed', 'error', 'cancelled', 'canceled', 'stopped', 'interrupted'].includes(
      state ?? '',
    ),
    turnKey: tail.key,
    userId: /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(rawId) ? rawId : null,
    userText:
      tail.userText ?? (bubble ? ((bubble as HTMLElement).innerText ?? bubble.textContent) : null),
    imageReady: !!last && state === 'complete' && !!loadedGeneratedImage(last),
  };
}
