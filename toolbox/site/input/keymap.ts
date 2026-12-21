import { normalizeShortcuts, parseChordLabel, shortcutChord } from '../../core/shortcuts.ts';
import { nativeSendButton } from './controls.ts';
import { verifiedKeyboardScope } from './keyboard-scope.ts';
export { verifiedKeyboardScope } from './keyboard-scope.ts';

export interface NativeBindings {
  send: string;
  background: string;
}

export const KEYBOARD_PATH = '/settings/keyboard-shortcuts';
export const ROW = '[data-settings-search-entry^="keyboard-shortcut-"]';
const SNAPSHOT = 'chatgpt-toolbox:observed-send-keys:v2:';
// 只缓存官网快捷键设置页明确显示的发送和后台发送组合。
const observations = new WeakMap<
  Document,
  { scope: string; stamp: string; keys: NativeBindings }
>();

export function keyboardRow(doc: Document, command: string): HTMLElement | null {
  if (!/^[\w.-]+$/.test(command)) return null;
  return doc.querySelector<HTMLElement>(
    `[data-settings-search-entry="keyboard-shortcut-${command}"]`,
  );
}

/** 每个 kbd 是一整组按键。录制过程中文案改成 Cancel，此时空控件不能解释成已禁用。 */
export function rowBindings(row: HTMLElement): string | null {
  const labels = Array.from(row.querySelectorAll('kbd'), (key) => key.textContent?.trim() ?? '');
  if (!labels.length) {
    return [...row.querySelectorAll('button[aria-label]')].some((b) =>
      /^(?:set shortcut|设置快捷键|为.+设置快捷键)/i.test(b.getAttribute('aria-label') ?? ''),
    )
      ? ''
      : null;
  }
  const chords = labels.map(parseChordLabel);
  return chords.every((v): v is string => v !== null) ? [...new Set(chords)].join(',') : null;
}

export function readVisibleBindings(doc: Document): NativeBindings | null {
  if (doc.location.pathname !== KEYBOARD_PATH) return null;
  const primary = keyboardRow(doc, 'composer.submit');
  const secondary = keyboardRow(doc, 'composer.submitInBackground');
  if (!primary || !secondary) return null;
  const send = rowBindings(primary);
  const background = rowBindings(secondary);
  return send !== null && background !== null ? { send, background } : null;
}

/** 同一账号的快捷键快照只对读取它时的前端版本有效。官网更换 data-build 后，旧快照即失效。 */
function siteStamp(doc: Document): string {
  return doc.documentElement?.getAttribute('data-build') ?? '';
}

export function rememberBindings(doc: Document, keys: NativeBindings): void {
  const scope = verifiedKeyboardScope(doc);
  if (!scope) return;
  const stamp = siteStamp(doc);
  const known = observations.get(doc);
  if (
    known?.scope === scope &&
    known.stamp === stamp &&
    known.keys.send === keys.send &&
    known.keys.background === keys.background
  )
    return;
  const next = { scope, stamp, keys };
  observations.set(doc, next);
  doc.defaultView!.localStorage.setItem(SNAPSHOT + scope, JSON.stringify(next));
}

export function forgetCachedBindings(doc: Document, event: StorageEvent): void {
  if (event.key?.startsWith(SNAPSHOT) || event.key === null) observations.delete(doc);
}

export function readBindings(doc: Document): NativeBindings | null {
  const scope = verifiedKeyboardScope(doc);
  if (!scope) return null;
  const stamp = siteStamp(doc);
  const inPage = observations.get(doc);
  if (inPage?.scope === scope && inPage.stamp === stamp) return inPage.keys;
  const stored = doc.defaultView!.localStorage.getItem(SNAPSHOT + scope);
  if (!stored) return null;
  try {
    const cached: unknown = JSON.parse(stored);
    if (
      !cached ||
      typeof cached !== 'object' ||
      !('stamp' in cached) ||
      cached.stamp !== stamp ||
      !('keys' in cached) ||
      !cached.keys ||
      typeof cached.keys !== 'object' ||
      !('send' in cached.keys) ||
      typeof cached.keys.send !== 'string' ||
      !('background' in cached.keys) ||
      typeof cached.keys.background !== 'string'
    )
      return null;
    const send = normalizeShortcuts(cached.keys.send);
    const background = normalizeShortcuts(cached.keys.background);
    if (send === null || background === null) return null;
    const keys = { send, background };
    observations.set(doc, { scope, stamp, keys });
    return keys;
  } catch {
    // 浏览器存储可由用户手动编辑，非法快照只能作为“未核实”。
    return null;
  }
}

export function classifyNativeSend(
  doc: Document,
  event: KeyboardEvent,
): 'send' | 'background' | 'other' | 'unknown' {
  if (event.isComposing || event.keyCode === 229) return 'other';
  const pressed = shortcutChord(event);
  if (!pressed) return 'other';
  const hint = nativeSendButton(doc)?.getAttribute('aria-keyshortcuts');
  if (hint && parseChordLabel(hint) === pressed) return 'send';
  const keys = readBindings(doc);
  if (!keys) return 'unknown';
  const primary = keys.send.split(',').includes(pressed);
  const background = keys.background.split(',').includes(pressed);
  if (primary && background) return 'unknown';
  return primary ? 'send' : background ? 'background' : 'other';
}

export function plainEnter(e: KeyboardEvent): boolean {
  return e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey;
}

/** 普通对话固定用 Enter 换行、⌘Enter 发送，覆盖官网默认值，也在官网快捷键尚未被观察到的首屏生效。
 * 发送先经过排队、模型与 Pro 确认，空闲的普通聊天把按键交给官网输入框提交。 */
export function composerKeyAction(doc: Document, event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return 'other';
  if (plainEnter(event)) return 'newline';
  if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
    const mac = /Mac|iPhone|iPad/u.test(doc.defaultView?.navigator.platform ?? '');
    if ((event.metaKey && !event.ctrlKey) || (!mac && event.ctrlKey && !event.metaKey))
      return 'send';
  }
  return classifyNativeSend(doc, event);
}
