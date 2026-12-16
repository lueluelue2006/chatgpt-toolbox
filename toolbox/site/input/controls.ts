import {
  activePage,
  composer,
  editor,
  EDITOR_SELECTOR,
  isDots,
  USER_BUBBLE_SELECTOR,
} from '../page.ts';
import { actionButton } from '../sending.ts';
export { hasAttachments } from './attachment-state.ts';

export type DraftField = HTMLTextAreaElement | HTMLElement;

export { isDots } from '../page.ts';

export function temporaryChat(doc: Document): boolean {
  if (new URL(doc.location.href).searchParams.get('temporary-chat') === 'true') return true;
  return !!activePage(doc).querySelector(
    '[data-temporary-chat="true"],[data-is-temporary-chat="true"]',
  );
}

/** Dots 复用同款富文本输入框，却没有 Chat 的 form。限定在它自己的 composer body，排除不可见首页。 */
export function draftField(doc: Document): DraftField | null {
  if (!isDots(doc)) return editor(doc);
  return activePage(doc).querySelector<HTMLElement>(`[data-composer-body] ${EDITOR_SELECTOR}`);
}

/** 整个输入框，包括附件和按钮。 */
export function inputSurface(doc: Document): Element | null {
  return isDots(doc) ? (draftField(doc)?.closest('[data-composer-body]') ?? null) : composer(doc);
}

function enabledAction(root: Element | null, label: RegExp): HTMLButtonElement | null {
  if (!root) return null;
  for (const button of root.querySelectorAll<HTMLButtonElement>('button')) {
    const name = button.getAttribute('aria-label') ?? button.title;
    if (!label.test(name.trim())) continue;
    if (
      button.disabled ||
      button.getAttribute('aria-disabled') === 'true' ||
      button.checkVisibility?.() === false
    )
      continue;
    return button;
  }
  return null;
}

/** 网站在同一个位置显示发送、插话或停止。只采用语义明确的发送按钮，所以合并过程中不会误点停止。 */
export function nativeSendButton(doc: Document): HTMLButtonElement | null {
  if (!isDots(doc)) return actionButton(doc, 'send');
  return enabledAction(inputSurface(doc), /^(?:send(?: message| prompt)?|发送(?:消息|提示词)?)$/i);
}

export function backgroundButton(doc: Document): HTMLButtonElement | null {
  return isDots(doc) ? null : actionButton(doc, 'background');
}

/** 官方用户消息的原生复制按钮通常与气泡同属 user 区域，助手消息的复制按钮也写着 Copy。 */
export function copiedUserPrompt(doc: Document, target: EventTarget | null): string | null {
  if (!(target instanceof doc.defaultView!.Element)) return null;
  const button = target.closest('button');
  if (
    !button ||
    !/^(copy(?: message| prompt)?|复制(?:消息|提示词)?)$/i.test(
      (button.ariaLabel ?? button.title).trim(),
    )
  )
    return null;
  const part = button.closest('[data-chatgpt-search-unit-key$=":user"]');
  return part?.querySelector<HTMLElement>(USER_BUBBLE_SELECTOR)?.innerText || null;
}

export function selectedUserText(doc: Document): string | null {
  const selection = doc.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const element = node.nodeType === 1 ? (node as Element) : node.parentElement;
  return element?.closest(USER_BUBBLE_SELECTOR) ? selection.toString() || null : null;
}

export const DICTATION_CONTROLS = '[data-dictation-recording-controls]';

export function isDictationEnd(button: HTMLButtonElement): boolean {
  return /^(?:cancel dictation|stop dictation|取消听写|停止听写|取消录音|停止录音)$/iu.test(
    button.getAttribute('aria-label')?.trim() ?? '',
  );
}

/** 录音条的 Send 直接发送录音；普通表单发送、停止和取消各有自己的入口。 */
export function isDictationSend(
  doc: Document,
  button: HTMLButtonElement,
  recording: Element,
): boolean {
  const form = composer(doc);
  return (
    !!form &&
    button.form === form &&
    button.type === 'button' &&
    /^(?:send|发送)$/iu.test(button.getAttribute('aria-label')?.trim() ?? '') &&
    button.closest(DICTATION_CONTROLS) === recording &&
    dictationControls(form) === recording
  );
}

export function dictationControls(surface: Element): Element | null {
  return surface.querySelector(DICTATION_CONTROLS);
}
