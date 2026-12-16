import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { shortcutChord } from '../../core/shortcuts.ts';
import { planNativeKeys } from '../../site/input/native-preset.ts';
import { createNativeRestore } from './native-restore.ts';

type Values = Record<string, string>;
const original: Values = {
  focusMainChat: 'Shift+Escape',
  newTask: 'Shift+Meta+KeyO',
  'composer.submit': 'Ctrl+KeyB,Alt+KeyQ',
  'composer.submitInBackground': 'Shift+Enter',
  'app.extra': 'Ctrl+KeyK',
};

function displayButton(doc: Document, label: string, click: () => void): HTMLButtonElement {
  const button = doc.createElement('button');
  button.setAttribute('aria-label', label);
  button.textContent = label;
  button.addEventListener('click', click);
  return button;
}

function fixture(values: Values, stored = new Map<string, unknown>()) {
  const win = new TestWindow({
    url: 'https://chatgpt.com/settings/keyboard-shortcuts',
  }) as unknown as Window & typeof globalThis;
  const doc = win.document;
  Object.defineProperty(win.navigator, 'platform', { value: 'MacIntel' });
  win.confirm = () => true;
  const search = doc.createElement('input');
  search.placeholder = 'Search shortcuts';
  doc.body.append(search);
  const events: string[] = [];
  const notes: string[] = [];
  const reports: string[] = [];
  const hooks: { beforeClick?: (id: string, type: string) => void } = {};
  const controller = new win.AbortController();
  function redraw(id: string): void {
    const row = doc.querySelector<HTMLElement>(
      '[data-settings-search-entry="keyboard-shortcut-' + id + '"]',
    )!;
    row.replaceChildren();
    const spec = values[id] ?? '';
    for (const chord of spec.split(',').filter(Boolean)) {
      const kbd = doc.createElement('kbd');
      kbd.textContent = chord;
      row.append(kbd);
    }
    if (spec)
      row.append(
        displayButton(doc, 'Clear shortcut for command', () => {
          events.push('clear:' + id);
          hooks.beforeClick?.(id, 'clear');
          values[id] = (values[id] ?? '').split(',').slice(1).join(',');
          redraw(id);
        }),
      );
    row.append(
      displayButton(
        doc,
        spec ? 'Create new shortcut for command' : 'Set shortcut for command',
        () => {
          events.push('record:' + id);
          hooks.beforeClick?.(id, 'record');
          const cancel = displayButton(doc, 'Cancel', () => redraw(id));
          cancel.addEventListener('keydown', (event) => {
            const code = shortcutChord(event);
            if (!code) return;
            values[id] = [values[id], code].filter(Boolean).join(',');
            redraw(id);
          });
          row.replaceChildren(cancel);
          cancel.focus();
        },
      ),
    );
  }
  for (const id of Object.keys(values)) {
    const row = doc.createElement('div');
    row.setAttribute('data-settings-search-entry', 'keyboard-shortcut-' + id);
    doc.body.append(row);
    redraw(id);
  }
  const ctx: FeatureContext = {
    win,
    doc,
    signal: controller.signal,
    onCleanup() {},
    notify: (msg) => notes.push(msg),
    report: (_area, msg) => reports.push(msg),
    diagnose() {},
    settings: {
      get: <T>(key: string, fallback: T): T =>
        stored.has(key) ? (structuredClone(stored.get(key)) as T) : fallback,
      set: (key, data) => {
        stored.set(key, structuredClone(data));
      },
      watch: () => () => {},
    },
  };
  return { ctx, controller, events, hooks, notes, reports, values, redraw, search, stored };
}

test('先保存原始多别名，整套预设完成后可原样撤销', async () => {
  const f = fixture({ ...original });
  let durableAtFirstClick = false;
  f.hooks.beforeClick = () => {
    if (f.events.length === 1) {
      const state = f.stored.get('input.native-keys.undo.v2:work-a') as {
        id: string;
        original: string;
      }[];
      durableAtFirstClick = state?.some(
        (row) => row.id === 'composer.submit' && row.original === original['composer.submit'],
      );
    }
  };
  const change = createNativeRestore(f.ctx, () => 'work-a');
  await change(false);
  assert.equal(durableAtFirstClick, true);
  assert.equal(f.values['composer.submit'], 'Meta+Enter');
  assert.equal(f.values['composer.submitInBackground'], '');
  assert.equal(f.values['app.extra'], '');
  assert.deepEqual(f.reports, []);
  await change(true);
  assert.deepEqual(f.values, original);
  assert.deepEqual(f.reports, []);
});

test('清除后在录制中断，重新加载及重试仍可找回首次操作前的全部原始值', async () => {
  const f = fixture({ ...original });
  f.hooks.beforeClick = (_id, type) => {
    if (type === 'record') f.controller.abort();
  };
  await createNativeRestore(f.ctx, () => 'a')(false);
  assert.equal(f.values['composer.submit'], '');
  assert.ok(f.reports.length);
  const resumed = fixture(f.values, f.stored);
  const change = createNativeRestore(resumed.ctx, () => 'a');
  await change(false);
  assert.equal(f.values['composer.submit'], 'Meta+Enter');
  await change(true);
  assert.deepEqual(f.values, original);
  assert.deepEqual(resumed.reports, []);
});

test('账号在一次清除中切换，原账号保留恢复记录，新账号不会继续修改或接手撤销', async () => {
  const f = fixture({ ...original });
  let scope = 'work-a';
  f.hooks.beforeClick = () => {
    scope = 'work-b';
  };
  const change = createNativeRestore(f.ctx, () => scope);
  await change(false);
  assert.equal(f.events.length, 1);
  assert.ok(f.stored.has('input.native-keys.undo.v2:work-a'));
  assert.equal(f.stored.has('input.native-keys.undo.v2:work-b'), false);
  await change(true);
  assert.equal(f.events.length, 1);
  scope = 'work-a';
  delete f.hooks.beforeClick;
  await change(true);
  assert.deepEqual(f.values, original);
});

test('撤销时用户手工另改的行保持手工值，其他行仍可恢复', async () => {
  const f = fixture({ ...original });
  const change = createNativeRestore(f.ctx, () => 'main');
  await change(false);
  f.values['app.extra'] = 'Ctrl+KeyJ';
  f.redraw('app.extra');
  await change(true);
  assert.deepEqual(f.values, { ...original, 'app.extra': 'Ctrl+KeyJ' });
});

test('输入搜索词后即便三个目标都在也不能应用；目标行不可读时同样保留配置', async () => {
  const f = fixture({ ...original });
  f.search.value = 'a';
  assert.equal(planNativeKeys(f.ctx.doc, true), null);
  await createNativeRestore(f.ctx, () => 'a')(false);
  assert.equal(f.events.length, 0);
  f.search.value = '';
  const row = f.ctx.doc.querySelector(
    '[data-settings-search-entry="keyboard-shortcut-composer.submit"]',
  )!;
  row.replaceChildren(f.ctx.doc.createElement('kbd'));
  row.querySelector('kbd')!.textContent = '无法识别的组合';
  assert.equal(planNativeKeys(f.ctx.doc, true), null);
});

test('保存恢复记录失败或身份未确认时，不点击任何官网设置控件', async () => {
  const f = fixture({ ...original });
  await createNativeRestore(f.ctx, () => null)(false);
  assert.equal(f.events.length, 0);
  const failing = {
    ...f.ctx,
    settings: {
      ...f.ctx.settings,
      set() {
        throw new Error('存储故障');
      },
    },
  };
  await createNativeRestore(failing, () => 'a')(false);
  assert.equal(f.events.length, 0);
  assert.deepEqual(f.values, original);
  assert.ok(f.reports.length);
});
