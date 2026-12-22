import { tr } from '../../core/i18n.ts';
import { KEYBOARD_PATH, ROW, keyboardRow, rowBindings } from './keymap.ts';

export interface KeyChange {
  id: string;
  before: string;
  after: string;
}

export interface NativeKeyboardPlan {
  changes: KeyChange[];
  skipped: number;
}

export interface NativeWriteGuard {
  /** 每次点官网控件前重新核实身份、功能开关和当前设置页。 */
  active(): boolean;
  /** 点之前记录所有可预见的回显，官网确认后缩小为唯一结果。写入失败会阻止点击。 */
  checkpoint(states: readonly string[]): void;
}

function targets(mac: boolean): Record<string, string> {
  return {
    focusMainChat: 'Shift+Escape',
    newTask: mac ? 'Shift+Meta+KeyO' : 'Ctrl+Shift+KeyO',
    'composer.submit': mac ? 'Meta+Enter' : 'Ctrl+Enter',
  };
}

type Control = 'clear' | 'set' | 'add';
const labels: Record<Control, RegExp> = {
  clear: /^(?:clear shortcut|清除快捷键|清除.+快捷键)/i,
  set: /^(?:set shortcut|设置快捷键|为.+设置快捷键)/i,
  add: /^(?:create new shortcut|add shortcut|添加快捷键|创建.+快捷键)/i,
};

function control(row: HTMLElement | null, kind: Control): HTMLButtonElement | null {
  if (!row) return null;
  return (
    [...row.querySelectorAll<HTMLButtonElement>('button[aria-label]')].find(
      (button) => !button.disabled && labels[kind].test(button.getAttribute('aria-label') ?? ''),
    ) ?? null
  );
}

export function nativeKeyboardRows(doc: Document): HTMLElement[] {
  return doc.location.pathname === KEYBOARD_PATH ? [...doc.querySelectorAll<HTMLElement>(ROW)] : [];
}

/** 搜索会让官网只挂载命中的行，即便三个目标都还可见，列表也可能不完整。 */
export function wholeKeyboardPage(doc: Document): boolean {
  if (doc.location.pathname !== KEYBOARD_PATH) return false;
  const search = [
    ...doc.querySelectorAll<HTMLInputElement>('input[placeholder],input[aria-label]'),
  ].find((field) => {
    const label = [field.placeholder, field.getAttribute('aria-label')].join(' ');
    return /shortcut|快捷键/i.test(label) && /search|filter|搜索|筛选/i.test(label);
  });
  return (
    !!search &&
    search.value.trim() === '' &&
    ['focusMainChat', 'newTask', 'composer.submit', 'composer.submitInBackground'].every((id) =>
      keyboardRow(doc, id),
    )
  );
}

export function planNativeKeys(doc: Document, mac: boolean): NativeKeyboardPlan | null {
  if (!wholeKeyboardPage(doc)) return null;
  const desired = targets(mac);
  const changes: KeyChange[] = [];
  let skipped = 0;
  for (const row of nativeKeyboardRows(doc)) {
    const id = row.getAttribute('data-settings-search-entry')!.slice('keyboard-shortcut-'.length);
    const before = rowBindings(row);
    const after = desired[id] ?? '';
    if (before === null || (before && before !== after && !control(row, 'clear'))) {
      // 核心三项必须可核对，否则不能把其余快捷键都停掉却漏了普通发送。
      if (Object.hasOwn(desired, id)) return null;
      skipped++;
      continue;
    }
    if (before !== after) changes.push({ id, before, after });
  }
  return { changes, skipped };
}

function requireActive(doc: Document, signal: AbortSignal, guard: NativeWriteGuard): void {
  if (signal.aborted || doc.location.pathname !== KEYBOARD_PATH || !guard.active())
    throw new Error(tr('当前账号、快捷键设置或功能状态已变化'));
}

function waitFor(
  doc: Document,
  signal: AbortSignal,
  guard: NativeWriteGuard,
  ready: () => boolean,
): Promise<void> {
  requireActive(doc, signal, guard);
  if (ready()) return Promise.resolve();
  const win = doc.defaultView!;
  return new Promise((resolve, reject) => {
    const finish = (failure?: unknown) => {
      observer.disconnect();
      win.clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      if (failure !== undefined) reject(failure);
      else resolve();
    };
    const abort = () => finish(new Error(tr('快捷键设置已关闭')));
    const observer = new win.MutationObserver(() => {
      try {
        requireActive(doc, signal, guard);
        if (ready()) finish();
      } catch (error) {
        finish(error);
      }
    });
    const timeout = win.setTimeout(
      () => finish(new Error(tr('官网尚未确认新绑定，请检查当前行'))),
      2200,
    );
    signal.addEventListener('abort', abort, { once: true });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
  });
}

/** 一次“清除”可移除一个别名，也有控件会清空整行；增加或替换为其他键都不是该点击的结果。 */
function afterRemovingOne(before: string): string[] {
  const chords = before.split(',');
  return [
    ...new Set([
      '',
      ...chords.map((_key, index) => chords.filter((_other, other) => other !== index).join(',')),
    ]),
  ];
}

function cancelButton(row: HTMLElement | null): HTMLButtonElement | null {
  if (!row) return null;
  return (
    [...row.querySelectorAll('button')].find((button) =>
      /^(cancel|取消)$/i.test((button.innerText || button.getAttribute('aria-label') || '').trim()),
    ) ?? null
  );
}

function emitChord(target: Element, codeSpec: string): void {
  const win = target.ownerDocument.defaultView!;
  const parts = codeSpec.split('+');
  const code = parts.pop()!;
  const shifted = parts.includes('Shift');
  const letter = /^Key[A-Z]$/.test(code) ? code.slice(3) : '';
  const key = letter
    ? shifted
      ? letter
      : letter.toLowerCase()
    : /^Digit[0-9]$/.test(code)
      ? code.slice(5)
      : code === 'Space'
        ? ' '
        : code;
  const init: KeyboardEventInit = {
    code,
    key,
    bubbles: true,
    cancelable: true,
    ctrlKey: parts.includes('Ctrl'),
    altKey: parts.includes('Alt'),
    metaKey: parts.includes('Meta'),
    shiftKey: shifted,
  };
  target.dispatchEvent(new win.KeyboardEvent('keydown', init));
  target.dispatchEvent(new win.KeyboardEvent('keyup', init));
}

function currentValue(doc: Document, id: string): string | null {
  const row = keyboardRow(doc, id);
  return row ? rowBindings(row) : null;
}

async function recordChord(
  doc: Document,
  id: string,
  from: string,
  chord: string,
  signal: AbortSignal,
  guard: NativeWriteGuard,
): Promise<string> {
  requireActive(doc, signal, guard);
  const expected = from ? from + ',' + chord : chord;
  const row = () => keyboardRow(doc, id);
  const record = control(row(), from ? 'add' : 'set');
  if (currentValue(doc, id) !== from || !record) throw new Error(tr('官网没有提供预期的录制控件'));
  guard.checkpoint([from, expected]);
  record.click();
  let ownRecorder: HTMLButtonElement | null = null;
  try {
    await waitFor(doc, signal, guard, () => !!cancelButton(row()));
    requireActive(doc, signal, guard);
    ownRecorder = cancelButton(row());
    const focus = doc.activeElement;
    if (!focus || !row()?.contains(focus)) throw new Error(tr('按键录制已失去焦点'));
    emitChord(focus, chord);
    await waitFor(doc, signal, guard, () => currentValue(doc, id) === expected);
    requireActive(doc, signal, guard);
    guard.checkpoint([expected]);
    return expected;
  } finally {
    // 录制失败时退出本次打开的录制器，原组合已持久记录。身份变化后由用户在原账号继续。
    if (ownRecorder && !signal.aborted && guard.active() && ownRecorder === cancelButton(row()))
      ownRecorder.click();
  }
}

/** 每次官网确认一项才开始下一步，清除次数上限来自原来显示的别名数量。 */
export async function writeNativeRow(
  doc: Document,
  change: KeyChange,
  signal: AbortSignal,
  guard: NativeWriteGuard,
): Promise<void> {
  requireActive(doc, signal, guard);
  let value = currentValue(doc, change.id);
  if (value !== change.before) throw new Error(tr('官网快捷键已在其他位置更改'));
  if (value === change.after) return;
  const maximum = value ? value.split(',').length : 0;
  for (let index = 0; value && index < maximum; index++) {
    requireActive(doc, signal, guard);
    const clear = control(keyboardRow(doc, change.id), 'clear');
    if (!clear || currentValue(doc, change.id) !== value)
      throw new Error(tr('官网没有提供预期的清除控件'));
    const allowed = afterRemovingOne(value);
    guard.checkpoint([value, ...allowed]);
    clear.click();
    await waitFor(doc, signal, guard, () => {
      const now = currentValue(doc, change.id);
      return now !== null && allowed.includes(now);
    });
    requireActive(doc, signal, guard);
    value = currentValue(doc, change.id);
    if (value === null || !allowed.includes(value)) throw new Error(tr('清除后的快捷键与预期不同'));
    guard.checkpoint([value]);
  }
  if (value !== '') throw new Error(tr('官网没有确认清空原组合'));
  for (const chord of change.after.split(',').filter(Boolean)) {
    value = await recordChord(doc, change.id, value, chord, signal, guard);
  }
  if (currentValue(doc, change.id) !== change.after)
    throw new Error(tr('官网显示的组合与预期不同'));
}
