import { tr } from '../core/i18n.ts';
import {
  chordLabel,
  parseChordLabel,
  setShortcutRecorder,
  shortcutChord,
} from '../core/shortcuts.ts';
import { button, element } from './dom.ts';
import type { PanelField } from './model.ts';

type Input = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Value = string | boolean | number;
type Parsed = { value: Value } | { error: string };

export function createInput(doc: Document, field: PanelField): Input {
  if (field.kind === 'choice') {
    const select = element(doc, 'select');
    for (const option of field.options) {
      const item = element(doc, 'option', option.label);
      item.value = option.value;
      select.append(item);
    }
    return select;
  }
  if (field.kind === 'multiline') {
    const text = element(doc, 'textarea');
    text.rows = 4;
    text.placeholder = field.placeholder ?? '';
    return text;
  }
  const input = element(doc, 'input');
  if (field.kind === 'boolean') {
    input.type = 'checkbox';
  } else if (field.kind === 'number') {
    input.type = 'number';
    input.step = field.step === undefined ? 'any' : String(field.step);
    if (field.min !== undefined) input.min = String(field.min);
    if (field.max !== undefined) input.max = String(field.max);
  } else {
    input.type = 'text';
    input.autocomplete = 'off';
    input.placeholder = field.placeholder ?? '';
    if (field.kind === 'shortcut') {
      input.spellcheck = false;
      input.dataset.shortcut = '';
    }
  }
  return input;
}

/** 快捷键在框里显示成 ⌘I，读写和保存仍用 Meta+KeyI。写错时原样返回，由保存时提示。 */
export function readDraft(input: Input): string {
  if (input.type === 'checkbox') return String((input as HTMLInputElement).checked);
  if (input.dataset.shortcut === undefined || !input.value.trim()) return input.value;
  return parseChordLabel(input.value) ?? input.value;
}

export function writeDraft(input: Input, text: string): void {
  if (input.type === 'checkbox') (input as HTMLInputElement).checked = text === 'true';
  else if (input.dataset.shortcut === undefined) input.value = text;
  else input.value = text.split(',').map(chordLabel).join(', ');
}

export function parseInput(input: Input, field: PanelField): Parsed {
  const draft = readDraft(input);
  if (field.kind === 'shortcut') {
    const value = draft.trim() ? parseChordLabel(draft) : '';
    return value === null
      ? { error: tr('组合键格式有误，请重新录制或用逗号分隔多个组合键。') }
      : { value };
  }
  if (field.kind === 'number') {
    const value = Number(draft);
    if (!draft.trim() || !Number.isFinite(value) || !input.validity.valid) {
      return { error: tr('请输入符合范围和步长的数值。') };
    }
    return { value };
  }
  if (field.kind === 'boolean') return { value: draft === 'true' };
  // 自定义 Prompt 的换行和首尾空格参与实际输入，逐字保留。
  return { value: draft };
}

export function shortcutRecorder(
  doc: Document,
  input: Input,
  changed: () => void,
  message: (text: string) => void,
): HTMLButtonElement {
  let recording = false;
  const control = button(doc, tr('录制快捷键'), () => {
    recording = !recording;
    display();
    if (recording) control.focus();
  });
  function display(): void {
    setShortcutRecorder(control, recording ? accept : null);
    control.textContent = recording ? tr('按下组合键…') : tr('录制快捷键');
    control.setAttribute('aria-pressed', String(recording));
    message(recording ? tr('按 Esc 取消。录制结果会替换输入框中的快捷键。') : '');
  }
  function accept(chord: string): void {
    writeDraft(input, chord);
    recording = false;
    display();
    changed();
    input.focus();
  }
  control.addEventListener('blur', () => {
    if (!recording) return;
    recording = false;
    display();
  });
  control.addEventListener('keydown', (event) => {
    if (!recording) return;
    if (event.isComposing) return;
    if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (
      event.key === 'Escape' &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      recording = false;
      display();
      return;
    }
    const chord = shortcutChord(event);
    if (chord) accept(chord);
  });
  return control;
}
