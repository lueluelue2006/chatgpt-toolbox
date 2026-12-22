import { tr } from '../core/i18n.ts';
import { button, element } from './dom.ts';
import { createInput, parseInput, readDraft, shortcutRecorder, writeDraft } from './field-input.ts';
import type { PanelApi, PanelField } from './model.ts';

type Drafts = Map<string, string>;
type Settings = PanelApi['settings'];

function makeForm(doc: Document, field: PanelField, index: number) {
  const node = element(doc, 'form', '', 'field');
  // 键名跟随保存的数据，字段调序或翻译标签时仍能定位到同一项设置。
  node.dataset.setting = field.key;
  node.noValidate = true;
  const input = createInput(doc, field);
  input.id = 'toolbox-setting-' + index;
  const label = element(doc, 'label', field.label);
  label.htmlFor = input.id;
  const description = element(doc, 'p', field.description ?? '', 'description');
  description.id = input.id + '-help';
  description.hidden = !field.description;
  const status = element(doc, 'span', '', 'field-status');
  status.id = input.id + '-status';
  status.setAttribute('role', 'status');
  input.setAttribute('aria-describedby', description.id + ' ' + status.id);
  const save = element(doc, 'button', tr('保存'));
  save.type = 'submit';
  const operations = element(doc, 'div', '', 'actions');
  node.append(label, description, input, operations);
  return { node, input, status, save, operations };
}

function fieldEditor(
  doc: Document,
  field: PanelField,
  settings: Settings,
  drafts: Drafts,
  index: number,
): { node: HTMLFormElement; stop: () => void } {
  const { node, input, status, save, operations } = makeForm(doc, field, index);
  const reset = button(doc, tr('恢复默认'), () => commit(field.defaultValue, tr('已恢复默认值。')));
  let stored = String(settings.get(field.key, field.defaultValue));
  // 面板关闭期间，另一标签页可能已保存同样的草稿，此时继续跟随后续同步。
  if (drafts.get(field.key) === stored) drafts.delete(field.key);
  writeDraft(input, drafts.get(field.key) ?? stored);

  function updateButtons(): void {
    save.disabled = readDraft(input) === stored;
    reset.disabled = stored === String(field.defaultValue) && readDraft(input) === stored;
  }
  function changed(): void {
    const draft = readDraft(input);
    if (draft === stored) drafts.delete(field.key);
    else drafts.set(field.key, draft);
    input.removeAttribute('aria-invalid');
    status.textContent = '';
    updateButtons();
  }
  function commit(value: string | number | boolean, success: string): void {
    try {
      settings.set(field.key, value);
      stored = String(value);
      drafts.delete(field.key);
      writeDraft(input, stored);
      input.removeAttribute('aria-invalid');
      status.textContent = success;
      updateButtons();
    } catch (error) {
      status.textContent = tr(
        '保存失败：{0}',
        error instanceof Error ? error.message : String(error),
      );
    }
  }
  node.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = parseInput(input, field);
    if ('error' in result) {
      status.textContent = result.error;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    } else commit(result.value, tr('已保存。'));
  });
  input.addEventListener('input', changed);
  input.addEventListener('change', changed);
  if (field.kind === 'shortcut') {
    operations.append(
      shortcutRecorder(doc, input, changed, (text) => {
        status.textContent = text;
      }),
    );
  }
  operations.append(save, reset, status);
  updateButtons();
  const stop = settings.watch(field.key, () => {
    const next = String(settings.get(field.key, field.defaultValue));
    if (next === stored) return;
    stored = next;
    // 同步远端已保存的值，同时保留本标签页正在输入的草稿和光标位置。
    if (!drafts.has(field.key)) writeDraft(input, stored);
    else if (readDraft(input) === stored) drafts.delete(field.key);
    else status.textContent = tr('其他标签页已更新。保存将采用这里的内容。');
    updateButtons();
  });
  return { node, stop };
}

export function settingsView(doc: Document, api: PanelApi, parent: HTMLElement, drafts: Drafts) {
  const rows = new Map<string, ReturnType<typeof fieldEditor>>();
  const groups = new Map<string, HTMLFieldSetElement>();
  const empty = element(doc, 'p', tr('当前功能没有可编辑的偏好设置。'), 'empty');
  parent.append(empty);
  let index = 0;
  function refresh(): void {
    const fields = api.fields();
    const keys = new Set(fields.map((field) => field.key));
    for (const [key, row] of rows) {
      if (keys.has(key)) continue;
      row.stop();
      row.node.remove();
      rows.delete(key);
    }
    for (const field of fields) {
      if (rows.has(field.key)) continue;
      let group = groups.get(field.featureId);
      if (!group) {
        group = element(doc, 'fieldset');
        group.append(element(doc, 'legend', field.featureName));
        parent.append(group);
        groups.set(field.featureId, group);
      }
      const row = fieldEditor(doc, field, api.settings, drafts, ++index);
      group.append(row.node);
      rows.set(field.key, row);
    }
    for (const [id, group] of groups) {
      if (group.querySelector('form')) continue;
      group.remove();
      groups.delete(id);
    }
    empty.hidden = fields.length > 0;
  }
  return {
    refresh,
    stop: () => {
      for (const row of rows.values()) row.stop();
    },
  };
}
