import { tr } from '../../core/i18n.ts';
import css from './confirmation.css';
import { captureActiveIdentity } from '../../storage/account.ts';
import { actionButton, usable, type SendAction } from '../../site/sending.ts';
import { inTextChat, type SelectedModel } from '../../site/models.ts';
import { isProLevel } from '../../site/models/levels.ts';
import { backgroundButton, dictationControls, isDictationSend } from '../../site/input/controls.ts';
import { composer, editor } from '../../site/page.ts';

/** 正在生成的这一轮实际使用的模型，来自官网自己的请求。 */
export interface RunningModel {
  readonly model: string;
  readonly effort: string | null;
}

/** 独立的 5.6 Pro 用量宽松，一直不需要确认。其余 Pro，包括 ultra 强度，都要确认。 */
export function needsProApproval(model: string | null, effort: string | null): boolean {
  return isProLevel(model, effort) && (effort === 'ultra' || !/5[.\s_-]?6/iu.test(model ?? ''));
}

export function requiresApproval(
  action: SendAction,
  selected: SelectedModel | null,
  running: RunningModel | null,
): boolean {
  if (action === 'stop') {
    // 停止会浪费已经用掉的 Pro 次数，因此 5.6 Pro 也要确认。
    if (running) return isProLevel(running.model, running.effort);
    return !selected || selected.pro;
  }
  if (action === 'steer' && running) return needsProApproval(running.model, running.effort);
  // 读不到档位时不能当作普通模型放行。
  return !selected || needsProApproval(selected.model, selected.effort);
}

/** 菜单、输入框和请求对同一档位的文案可能不同，只比较模型标识和强度。 */
export function modelSignature(selected: RunningModel | null): string | null {
  return selected && selected.model + '/' + (selected.effort ?? '');
}

/** 停止和插话作用于正在生成的回复，新发送使用输入框当前选择。许可与确认窗口应指向同一个模型。 */
export function approvalTarget(
  action: SendAction,
  selected: SelectedModel | null,
  running: RunningModel | null,
) {
  if ((action === 'stop' || action === 'steer') && running) {
    const same = modelSignature(selected) === modelSignature(running);
    return {
      label: same && selected ? selected.label : running.model,
      signature: modelSignature(running),
    };
  }
  return { label: selected?.label ?? null, signature: modelSignature(selected) };
}

export interface Replay {
  readonly form: HTMLFormElement;
  readonly button: HTMLButtonElement;
  readonly kind: SendAction;
  readonly recording: Element | null;
  readonly draft: string;
  readonly at: number;
  requestId?: string;
  submitted: boolean;
}

function approvalActionButton(doc: Document, action: SendAction): HTMLButtonElement | null {
  return action === 'background' ? backgroundButton(doc) : actionButton(doc, action);
}

/** 官网自己的同表单提交是已确认点击的下半步，每次点击只接收一次。 */
export function acceptReplaySubmit(
  doc: Document,
  event: SubmitEvent,
  replay: Replay | null,
  replaying: boolean,
): boolean {
  if (!replay || replay.form !== event.target || replay.kind === 'stop' || replay.submitted)
    return false;
  if (!replaying) {
    const follows =
      Date.now() - replay.at < 1000 &&
      replay.draft === (editor(doc)?.textContent ?? '') &&
      (event.submitter === replay.button ||
        (!event.submitter && replay.button === approvalActionButton(doc, replay.kind)));
    if (!follows) return false;
  }
  replay.submitted = true;
  return true;
}

/** 官网可能先收起录音条再派发。替换表单或开始另一段录音后，旧许可即失效。 */
export function permitOwner(doc: Document, form: HTMLFormElement, recording: Element | null) {
  const owner = captureActiveIdentity(doc);
  if (!recording) return owner ?? undefined;
  return () => {
    const current = dictationControls(form);
    return composer(doc) === form && (!current || current === recording) && (!owner || owner());
  };
}

/** 普通草稿须保持原文；实时转录可继续更新，录音提交由调用方核对同一个原生控件。 */
export function approvalButton(
  doc: Document,
  button: HTMLButtonElement,
  action: SendAction,
  recording: Element | null,
) {
  const form = composer(doc),
    field = editor(doc),
    route = doc.location.pathname;
  const draft = field?.textContent ?? '';
  const owner = captureActiveIdentity(doc);
  const current = () => {
    if (
      doc.location.pathname !== route ||
      (owner && !owner()) ||
      composer(doc) !== form ||
      !inTextChat(doc)
    )
      return null;
    if (recording) return usable(button) && isDictationSend(doc, button, recording) ? button : null;
    if (editor(doc) !== field || (field?.textContent ?? '') !== draft) return null;
    return approvalActionButton(doc, action);
  };
  const waiting = (replay: Replay | null) =>
    replay?.form === form &&
    replay.kind === action &&
    replay.recording === recording &&
    (!!recording || replay.draft === draft) &&
    Date.now() - replay.at < 15_000;
  return { current, waiting };
}

function blockConfirmKeys(dialog: HTMLDialogElement) {
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
}

function choiceButton(doc: Document, text: string, act: () => void): HTMLButtonElement {
  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', (event) => {
    if (event.detail < 2) act();
  });
  return button;
}

type Choice = 'approve' | 'cancel';

/** 点击第一步只进入确认页。第二步由另一颗按钮承担，双击同一按钮不能连续放行。 */
export function askApproval(
  doc: Document,
  signal: AbortSignal,
  action: SendAction,
  modelLabel: string | null,
): Promise<Choice> {
  if (signal.aborted || !doc.body) return Promise.resolve('cancel');
  return new Promise((resolve) => {
    const dlg = doc.createElement('dialog');
    dlg.dataset.cgtProConfirm = '';
    const style = doc.createElement('style');
    style.textContent = css;
    const title = doc.createElement('h2');
    const prose = doc.createElement('p');
    const controls = doc.createElement('footer');
    const stop = action === 'stop';
    const verb = stop ? tr('停止') : action === 'steer' ? tr('插话') : tr('发送');
    title.textContent = stop
      ? tr('确定停止这次 Pro 回复吗？')
      : modelLabel
        ? tr('确定用 {0} {1}吗？', modelLabel, verb)
        : tr('确认这次模型选择后再{0}吗？', verb);
    dlg.setAttribute('aria-label', title.textContent);
    prose.textContent = stop
      ? tr('停止后将中断当前回复。')
      : modelLabel
        ? tr('这一档会消耗 Pro 用量，每次都需要单独确认。')
        : tr('当前模型档位无法核实，请检查后再确认。');
    const help = doc.createElement('p');
    help.className = 'note';
    help.textContent = stop ? tr('Esc 可取消。') : tr('继续使用当前模型需要点击两次。Esc 可取消。');
    blockConfirmKeys(dlg);
    let resolved = false;
    function finish(choice: Choice): void {
      if (resolved) return;
      resolved = true;
      signal.removeEventListener('abort', cancel);
      dlg.remove();
      resolve(choice);
    }
    function cancel(): void {
      finish('cancel');
    }
    const cancelButton = choiceButton(doc, tr('取消'), cancel);
    controls.append(cancelButton);
    const first = choiceButton(doc, stop ? tr('确认停止') : tr('继续{0}', verb), () => {
      if (stop) {
        finish('approve');
        return;
      }
      const final = choiceButton(doc, tr('确认{0}', verb), () => finish('approve'));
      final.dataset.final = '';
      // 交换按钮位置并把焦点交还取消，避免一次双击或按住 Enter 触发两次确认。
      first.remove();
      controls.insertBefore(final, cancelButton);
      prose.textContent = tr('确认后将使用当前档位{0}一次。', verb);
      cancelButton.focus();
    });
    first.dataset.confirm = '';
    controls.append(first);
    dlg.append(style, title, prose, help, controls);
    dlg.addEventListener('cancel', cancel);
    dlg.addEventListener('close', cancel);
    signal.addEventListener('abort', cancel, { once: true });
    doc.body.append(dlg);
    dlg.showModal();
    cancelButton.focus();
  });
}
