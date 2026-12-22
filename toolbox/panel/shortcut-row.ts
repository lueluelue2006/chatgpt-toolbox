import { tr } from '../core/i18n.ts';
import {
  chordLabel,
  normalizeShortcuts,
  setShortcutRecorder,
  shortcutChord,
} from '../core/shortcuts.ts';
import { button, element } from './dom.ts';
import type { PanelField, Settings } from '../core/controls.ts';

export type TextField = PanelField & { defaultValue: string };

function rowView(doc: Document, field: TextField) {
  const row = element(doc, 'div', '', 'key-row');
  row.dataset.setting = field.key;
  const title = element(doc, 'strong', field.label);
  const enabled = element(doc, 'button');
  enabled.type = 'button';
  enabled.setAttribute('role', 'switch');
  const head = element(doc, 'div', '', 'key-title');
  head.append(title, enabled);
  const controls = element(doc, 'div', '', 'key-controls');
  const edit = element(doc, 'div', '', 'prompt-edit');
  const state = element(doc, 'span', '', 'key-status');
  state.setAttribute('role', 'status');
  row.append(head, controls, edit, state);
  return { row, controls, edit, state, enabled };
}

/** 每行单独持有未保存的组合。不同功能共享设置存储，编辑中的草稿不因外部刷新而丢失。 */
class ShortcutEditor {
  readonly view: ReturnType<typeof rowView>;
  private draft: string[] = [];
  private editing = false;
  private recording: number | null = null;
  private readonly doc: Document;
  private readonly settings: Settings;
  private readonly field: TextField;
  private readonly prompt: TextField | undefined;
  constructor(
    doc: Document,
    settings: Settings,
    field: TextField,
    prompt: TextField | undefined,
    signal: AbortSignal,
  ) {
    this.doc = doc;
    this.settings = settings;
    this.field = field;
    this.prompt = prompt;
    this.view = rowView(doc, field);
    this.view.enabled.onclick = () => this.toggle();
    const unwatch = settings.watch<string>(field.key, () => {
      if (!this.editing) this.reset();
    });
    signal.addEventListener('abort', unwatch, { once: true });
    this.reset();
  }
  private get current() {
    return this.settings.get(this.field.key, this.field.defaultValue);
  }
  private get lastKey() {
    return 'keyboard.last.' + this.field.key;
  }
  private reset() {
    this.draft = this.current.split(',').filter(Boolean);
    this.editing = false;
    this.recording = null;
    this.draw();
  }
  private toggle() {
    const value = this.current;
    if (value) {
      this.settings.set(this.lastKey, value);
      this.settings.set(this.field.key, '');
      this.reset();
      return;
    }
    const previous = this.settings.get(this.lastKey, this.field.defaultValue);
    if (previous) {
      this.settings.set(this.field.key, previous);
      this.reset();
    } else this.capture(0);
  }
  private capture(index: number) {
    this.recording = index;
    this.editing = true;
    this.draw();
    this.view.controls.querySelector<HTMLButtonElement>('[data-recording]')?.focus();
  }
  private keyButton(label: string, index: number) {
    const active = this.recording === index;
    const key = button(this.doc, active ? tr('按下组合键…') : label, () => this.capture(index));
    key.className = 'keycap';
    const accept = (chord: string) => {
      if (this.recording !== index) return;
      if (this.draft.some((v, i) => i !== index && v === chord)) {
        this.view.state.textContent = tr('这个组合已经在列表中。');
        return;
      }
      this.draft[index] = chord;
      this.recording = null;
      this.draw();
    };
    if (active) {
      key.dataset.recording = '';
      setShortcutRecorder(key, accept);
    }
    key.onkeydown = (e) => {
      if (this.recording !== index || e.isComposing) return;
      if (e.key === 'Tab') {
        this.recording = null;
        setShortcutRecorder(key, null);
        delete key.dataset.recording;
        key.textContent = label || tr('添加');
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (e.key !== 'Escape') {
        const next = shortcutChord(e);
        if (next) accept(next);
        return;
      }
      this.recording = null;
      this.draw();
    };
    return key;
  }
  private save() {
    const next = normalizeShortcuts(this.draft.join(','));
    if (next === null) return;
    if (!next && this.current) this.settings.set(this.lastKey, this.current);
    this.settings.set(this.field.key, next);
    this.reset();
  }
  private draw() {
    const { enabled, controls, state, edit } = this.view;
    state.textContent = '';
    enabled.textContent = this.current ? tr('已启用') : tr('已关闭');
    enabled.setAttribute('aria-checked', String(!!this.current));
    enabled.setAttribute('aria-label', this.field.label + '，' + enabled.textContent);
    const nodes: HTMLElement[] = [];
    this.draft.forEach((v, i) => {
      const remove = button(this.doc, '×', () => {
        this.draft.splice(i, 1);
        this.recording = null;
        this.editing = true;
        this.draw();
      });
      remove.setAttribute('aria-label', tr('移除 {0}', chordLabel(v)));
      nodes.push(this.keyButton(chordLabel(v), i), remove);
    });
    if (this.recording === this.draft.length) nodes.push(this.keyButton('', this.recording));
    nodes.push(button(this.doc, tr('添加'), () => this.capture(this.draft.length)));
    const prompt = this.prompt;
    if (prompt)
      nodes.push(
        button(this.doc, tr('编辑 Prompt'), () =>
          editPrompt(this.doc, edit, this.settings, prompt),
        ),
      );
    nodes.push(
      button(this.doc, tr('恢复默认'), () => {
        this.draft = this.field.defaultValue.split(',').filter(Boolean);
        this.editing = true;
        this.recording = null;
        this.draw();
      }),
    );
    if (this.editing)
      nodes.push(
        button(this.doc, tr('取消'), () => this.reset()),
        button(this.doc, tr('保存'), () => this.save()),
      );
    controls.replaceChildren(...nodes);
  }
}
export function shortcutRow(
  doc: Document,
  settings: Settings,
  field: TextField,
  prompt: TextField | undefined,
  signal: AbortSignal,
) {
  return new ShortcutEditor(doc, settings, field, prompt, signal).view.row;
}

function editPrompt(doc: Document, slot: HTMLElement, settings: Settings, field: TextField) {
  const existing = slot.querySelector('textarea');
  if (existing) {
    existing.focus();
    return;
  }
  const area = element(doc, 'textarea');
  area.value = settings.get(field.key, field.defaultValue);
  area.rows = 4;
  area.setAttribute('aria-label', field.label);
  slot.replaceChildren(
    area,
    button(doc, tr('取消'), () => slot.replaceChildren()),
    button(doc, tr('保存 Prompt'), () => {
      settings.set(field.key, area.value);
      slot.replaceChildren();
    }),
  );
  area.focus();
}
