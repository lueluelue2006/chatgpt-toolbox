// 记录物理键而不是键帽字符，否则切换键盘布局或者按 Option 后就对应不上原来的组合。
type KeyState = Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>;
const modifiers = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const;
const modifierCodes = /^(?:Shift|Control|Alt|Meta|OS)(?:Left|Right)$/;
const commonCodes = [
  'Escape',
  'Tab',
  'CapsLock',
  'Enter',
  'Space',
  'Backspace',
  'Delete',
  'Insert',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Backquote',
  'Minus',
  'Equal',
  'BracketLeft',
  'BracketRight',
  'Backslash',
  'Semicolon',
  'Quote',
  'Comma',
  'Period',
  'Slash',
  'NumLock',
  'ScrollLock',
  'PrintScreen',
  'Pause',
  'ContextMenu',
  'Help',
  'Fn',
  'FnLock',
];

function validCode(code: string): boolean {
  return (
    /^[A-Za-z][A-Za-z0-9]*$/.test(code) && code !== 'Unidentified' && !modifierCodes.test(code)
  );
}

function chord(keys: readonly string[], code: string): string | null {
  if (!validCode(code)) return null;
  const canonical = new Set<string>();
  for (const key of keys) {
    const mod = modifiers.find((candidate) => candidate.toLowerCase() === key.toLowerCase());
    if (!mod || canonical.has(mod)) return null;
    canonical.add(mod);
  }
  return [...modifiers.filter((key) => canonical.has(key)), code].join('+');
}

export function shortcutChord(event: KeyState): string | null {
  if (!validCode(event.code)) return null;
  const keys: string[] = [];
  if (event.ctrlKey) keys.push('Ctrl');
  if (event.altKey) keys.push('Alt');
  if (event.shiftKey) keys.push('Shift');
  if (event.metaKey) keys.push('Meta');
  return [...keys, event.code].join('+');
}

const mac = typeof navigator !== 'undefined' && /^Mac/.test(navigator.platform);
const modifierLabels: Record<string, string> = mac
  ? { Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Meta: '⌘' }
  : { Ctrl: 'Ctrl+', Alt: 'Alt+', Shift: 'Shift+', Meta: 'Win+' };
const codeLabels: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Escape: 'Esc',
  Equal: '=',
  Minus: '-',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Period: '.',
  Slash: '/',
  Backquote: '`',
};

/** 保存的是物理键（Meta+KeyI），给人看的是 ⌘I。 */
export function chordLabel(chord: string): string {
  const keys = chord.split('+');
  const code = keys.pop() ?? '';
  const name = codeLabels[code] ?? code.replace(/^(?:Key|Digit)(?=.$)/, '');
  return keys.map((key) => modifierLabels[key] ?? key + '+').join('') + name;
}

/** 读回 chordLabel 写出的样子，也认得官网快捷键页和手动输入的常见写法。 */
export function parseChordLabel(text: string): string | null {
  const translated = text
    .replace(/⌃/g, 'Ctrl+')
    .replace(/⌥/g, 'Alt+')
    .replace(/⇧/g, 'Shift+')
    .replace(/⌘/g, 'Meta+')
    .replace(/[⏎↵↩]/g, 'Enter')
    .replace(/\b(?:Return)\b/gi, 'Enter')
    .replace(/\b(?:Cmd|Command|Win)\b/gi, 'Meta')
    .replace(/\bControl\b/gi, 'Ctrl')
    .replace(/\bOption\b/gi, 'Alt')
    .replace(/\s*\+\s*/g, '+')
    .trim();
  return translated ? normalizeShortcuts(translated) : null;
}

function parseCode(text: string): string | null {
  const symbol = Object.keys(codeLabels).find((code) => codeLabels[code] === text);
  if (symbol) return symbol;
  if (/^Esc$/i.test(text)) return 'Escape';
  if (/^(?:Key)?[A-Z]$/i.test(text)) return 'Key' + text.slice(-1).toUpperCase();
  if (/^(?:Digit)?[0-9]$/i.test(text)) return 'Digit' + text.slice(-1);
  if (/^F(?:[1-9]|1\d|2[0-4])$/i.test(text)) return text.toUpperCase();
  const standard = commonCodes.find((code) => code.toLowerCase() === text.toLowerCase());
  if (standard) return standard;
  // 冷门布局和媒体键也能录制。其余没有对应实体按键的拼写及时提示，避免保存无效绑定。
  return /^(?:Numpad|Intl|Lang|Audio|Media|Browser|Launch|Convert|NonConvert|KanaMode)[A-Za-z0-9]*$/.test(
    text,
  )
    ? text
    : null;
}

/** 一组可选按键以逗号分隔。空串是用户停用该键，null 才表示输入有误。 */
export function normalizeShortcuts(text: string): string | null {
  if (!text.trim()) return '';
  const normalized = new Set<string>();
  for (const alternative of text.split(',')) {
    const pieces = alternative.split('+').map((part) => part.trim());
    const code = parseCode(pieces.pop() ?? '');
    if (!code) return null;
    const value = chord(pieces, code);
    if (!value) return null;
    normalized.add(value);
  }
  return [...normalized].join(',');
}

const bindings = new Map<string, readonly string[]>();

function alternatives(spec: string): readonly string[] {
  const previous = bindings.get(spec);
  if (previous) return previous;
  const keys = normalizeShortcuts(spec)?.split(',') ?? [];
  // 普通输入也会经过按键监听，已验证的绑定只解析一次；试录大量不同组合时回收旧条目。
  if (bindings.size >= 128) bindings.clear();
  bindings.set(spec, keys);
  return keys;
}

/** 已在窗口捕获的保留键也沿用用户保存的绑定；空串仍表示停用该动作。 */
export function matchesChord(chord: string, spec: string): boolean {
  return typeof spec === 'string' && !!spec && alternatives(spec).includes(chord);
}

// 两处快捷键设置都使用按钮录制。原生按键需要在 window 截止，直接把组合交还给正在录制的按钮。
const recorders = new WeakMap<EventTarget, (chord: string) => void>();

export function setShortcutRecorder(
  target: EventTarget,
  record: ((chord: string) => void) | null,
): void {
  if (record) recorders.set(target, record);
  else recorders.delete(target);
}

export function recordCapturedChord(path: EventTarget[], chord: string): boolean {
  for (const target of path) {
    const record = recorders.get(target);
    if (record) {
      record(chord);
      return true;
    }
  }
  return false;
}

/** 设置面板的按键属于编辑器；捕获阶段也要沿 Shadow DOM 的实际路径识别。 */
export function matchesShortcut(event: KeyboardEvent, spec: string): boolean {
  if (
    event.isComposing ||
    event.keyCode === 229 ||
    event.defaultPrevented ||
    typeof spec !== 'string' ||
    !spec
  )
    return false;
  const pressed = shortcutChord(event);
  if (pressed === null || !matchesChord(pressed, spec)) return false;
  return !event
    .composedPath()
    .some(
      (item) =>
        'hasAttribute' in item &&
        typeof item.hasAttribute === 'function' &&
        item.hasAttribute('data-toolbox-ui'),
    );
}
