import type { FeatureContext } from '../../core/feature.ts';
import { matchesShortcut } from '../../core/shortcuts.ts';
import { onComposerKey } from '../../site/input/composer-keys.ts';
import { plainEnter } from '../../site/input/keymap.ts';
import { editor } from '../../site/page.ts';
import { actionButton, isComposerSendButton, readSendState } from '../../site/sending.ts';
import { nativeSubmissionMode } from '../../site/sending/native-mode.ts';
import { ADD, IMMEDIATE } from './keys.ts';

export type QueueIntent = 'enqueue' | 'submit' | 'steer';

export function editingOutsideComposer(doc: Document): boolean {
  const focus = doc.activeElement;
  return (
    !!focus?.matches('input,textarea,[contenteditable="true"]') && !editor(doc)?.contains(focus)
  );
}

export function canSubmitFilledHead(
  doc: Document,
  kind: 'send' | 'steer',
  turn: string | null,
  user: string | null,
): boolean {
  const mode = nativeSubmissionMode(doc);
  if (
    mode?.submitBlocked ||
    (mode?.busy && !mode.steer && kind === 'send') ||
    !actionButton(doc, kind, mode)
  )
    return false;
  const state = readSendState(doc);
  return state.turnKey === turn && (!user || !state.userId || state.userId === user);
}

/** 在 Pro 确认之前接收本地入队意图。队首回放和立即插话会主动点击官网按钮，
 * 这些程序点击不能再次入队。鼠标、触摸及键盘激活按钮均走浏览器的可信 click。 */
export function onQueueInput(
  ctx: FeatureContext,
  handle: (event: KeyboardEvent | MouseEvent, intent: QueueIntent) => void,
): void {
  const { doc, win, signal, settings } = ctx;
  onComposerKey(doc, 'queue', signal, (event) => {
    if (event.isComposing || event.keyCode === 229 || plainEnter(event)) return;
    if (!(event.target instanceof win.Node) || !editor(doc)?.contains(event.target)) return;
    // Tab 不在这里：官网用它接受输入框里灰色的建议问题。
    if (matchesShortcut(event, settings.get(IMMEDIATE, 'Shift+Meta+Enter'))) handle(event, 'steer');
    else if (matchesShortcut(event, settings.get(ADD, 'Meta+Enter'))) handle(event, 'submit');
  });
  win.addEventListener(
    'click',
    (event) => {
      if (!event.isTrusted || event.button !== 0 || !(event.target instanceof win.Element)) return;
      const button = event.target.closest('button');
      if (button && isComposerSendButton(doc, button)) handle(event, 'submit');
    },
    { signal, capture: true },
  );
}
