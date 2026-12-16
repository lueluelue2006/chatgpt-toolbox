import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Window as TestWindow } from 'happy-dom';
import { chordLabel } from '../core/shortcuts.ts';
import { openStorage } from '../core/gm.ts';
import { createJournal } from '../core/journal.ts';
import { createSettings } from '../core/settings.ts';
import { reserveModelKeys } from '../features/models/reserved-keys.ts';
import { openDialog } from './dialog.ts';
import type { PanelApi } from './model.ts';

function setup(t: TestContext) {
  const browser = new TestWindow({ url: 'https://example.test/' });
  const win = browser as unknown as Window & typeof globalThis;
  const { document: doc } = win;
  const host = doc.body.appendChild(doc.createElement('div'));
  const root = host.attachShadow({ mode: 'open' });
  const subscribers = new Set<() => void>();
  const changed = () => {
    for (const listener of subscribers) listener();
  };
  const journal = createJournal(changed);
  const settings = createSettings(openStorage(win), (error) => {
    throw error;
  });
  let enabled = true;
  let action = '';
  const owner = { featureId: 'example', featureName: '示例功能' };
  const api: PanelApi = {
    version: '1.0.0',
    settings,
    features: () => [{ id: 'example', name: '示例功能', enabled, state: enabled ? 'on' : 'off' }],
    setEnabled(_id, value) {
      enabled = value;
      changed();
    },
    fields: () => [
      { ...owner, key: 'prompt', label: '自定义提示词', kind: 'multiline', defaultValue: '' },
      { ...owner, key: 'binding', label: '快捷键', kind: 'shortcut', defaultValue: 'Alt+KeyI' },
    ],
    actions: () => [{ featureId: 'example', id: 'open', label: '打开记录', enabled }],
    runAction(feature, id) {
      action = feature + '/' + id;
    },
    log: journal.log,
    diagnostics: journal.diagnostics,
    subscribe(fn) {
      subscribers.add(fn);
      return () => {
        subscribers.delete(fn);
      };
    },
  };
  const drafts = new Map<string, string>();
  const view = openDialog(win, root, api, drafts, () => {});
  t.after(async () => {
    view.close();
    await browser.happyDOM.close();
  });
  function tab(index: number): void {
    root.querySelectorAll<HTMLButtonElement>('[role=tab]')[index]!.click();
  }
  return { api, root, win, journal, view, drafts, tab, subscribers, action: () => action };
}

test('面板的开关会启停功能；直达操作先关闭设置并释放订阅', (t) => {
  const { api, root, action, subscribers } = setup(t);
  const input = root.querySelector<HTMLInputElement>('[role=switch]')!;
  assert.equal(input.checked, true);
  input.click();
  assert.equal(api.features()[0]?.enabled, false);
  input.click();
  root.querySelector<HTMLButtonElement>('.feature .actions button')!.click();
  assert.equal(action(), 'example/open');
  assert.equal(root.querySelector('dialog'), null);
  assert.equal(subscribers.size, 0);
});

test('其他标签页修改偏好时保留未保存的 Prompt、光标及换行，保存后可恢复默认', (t) => {
  const { win, root, api, tab } = setup(t);
  tab(1);
  const input = root.querySelector('textarea')!;
  const form = input.form!;
  input.focus();
  input.value = ' 第一行\n\n第二行 ';
  input.dispatchEvent(new win.Event('input'));
  input.setSelectionRange(2, 4);
  api.settings.set('prompt', '来自其他标签页');
  assert.equal(input.value, ' 第一行\n\n第二行 ');
  assert.equal(root.activeElement, input);
  assert.deepEqual([input.selectionStart, input.selectionEnd], [2, 4]);
  tab(2);
  tab(1);
  assert.equal(root.querySelector('textarea'), input);
  form.dispatchEvent(new win.Event('submit', { cancelable: true }));
  assert.equal(api.settings.get('prompt', ''), ' 第一行\n\n第二行 ');
  form.querySelector<HTMLButtonElement>('button[type=button]')!.click();
  assert.equal(input.value, '');
  assert.equal(api.settings.get('prompt', '失效'), '');
});

test('录制使用物理组合键；错误格式会保留原绑定，空串可停用快捷键', (t) => {
  const { win, root, api, tab } = setup(t);
  const controller = new win.AbortController();
  reserveModelKeys(win, controller.signal);
  t.after(() => controller.abort());
  tab(1);
  const input = root.querySelector<HTMLInputElement>('input[type=text]')!;
  const form = input.form!;
  const recorder = form.querySelector<HTMLButtonElement>('button[type=button]')!;
  recorder.click();
  recorder.dispatchEvent(
    new win.KeyboardEvent('keydown', {
      code: 'KeyU',
      key: 'u',
      metaKey: true,
      composed: true,
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(input.value, chordLabel('Meta+KeyU'));
  form.dispatchEvent(new win.Event('submit', { cancelable: true }));
  input.value = 'Ctrl++KeyA';
  input.dispatchEvent(new win.Event('input'));
  form.dispatchEvent(new win.Event('submit', { cancelable: true }));
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.equal(api.settings.get('binding', ''), 'Meta+KeyU');
  input.value = '';
  input.dispatchEvent(new win.Event('input'));
  form.dispatchEvent(new win.Event('submit', { cancelable: true }));
  assert.equal(api.settings.get('binding', '失效'), '');
});

test('面板重开时保留草稿，若其他标签页已保存相同内容则继续跟随同步', (t) => {
  const { api, root, win, tab, view, drafts } = setup(t);
  tab(1);
  const input = root.querySelector('textarea')!;
  input.value = '待用内容';
  input.dispatchEvent(new win.Event('input'));
  view.close();
  const reopened = openDialog(win, root, api, drafts, () => {});
  tab(1);
  assert.equal(root.querySelector('textarea')!.value, '待用内容');
  reopened.close();
  api.settings.set('prompt', '待用内容');
  const current = openDialog(win, root, api, drafts, () => {});
  tab(1);
  api.settings.set('prompt', '新保存的提示词');
  assert.equal(root.querySelector('textarea')!.value, '新保存的提示词');
  current.close();
});

test('官网检查由成功变为失败时显示最近失败，之前的成功仍能从历史查到', (t) => {
  const { root, tab, journal } = setup(t);
  journal.diagnose('example', 'site/composer.ts', true, '找到了输入框');
  journal.diagnose('example', 'site/composer.ts', false, '当前页面找不到输入框');
  journal.report('example', '面板操作', '启动失败');
  tab(2);
  const list = root.querySelector('#toolbox-page-2 ul')!;
  assert.match(list.textContent!, /异常.*示例功能.*site\/composer\.ts.*当前页面找不到输入框/s);
  assert.equal(list.children.length, 1);
  assert.match(root.querySelector('details')!.textContent!, /找到了输入框/);
  assert.match(root.querySelector('#toolbox-page-2 ul:last-child')!.textContent!, /启动失败/);
});

test('从官网快捷键入口直达偏好，文档尚未就绪和连续打开时都只保留一个窗口', async (t) => {
  const { api, win, view } = setup(t);
  view.close();
  // 核对对外入口，和正式用户脚本一样把独立 CSS 作为文本引入；构建完全在内存中进行。
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('./panel.ts', import.meta.url))],
    bundle: true,
    format: 'esm',
    loader: { '.css': 'text' },
    write: false,
  });
  const source = Buffer.from(bundle.outputFiles[0]!.contents).toString('base64');
  const { createPanel } = (await import(
    'data:text/javascript;base64,' + source
  )) as typeof import('./panel.ts');
  const doc = win.document;
  const body = doc.body;
  body.remove();
  const controller = new win.AbortController();
  const panel = createPanel(win, api, controller.signal);
  t.after(() => controller.abort());
  panel.openPreferences();
  panel.openPreferences();
  doc.documentElement.append(body);
  doc.dispatchEvent(new win.Event('DOMContentLoaded'));
  const root = doc.querySelector('[data-toolbox-panel-root]')!.shadowRoot!;
  assert.equal(root.querySelector('[aria-selected=true]')!.textContent, '快捷键与偏好');
  const input = root.querySelector('textarea')!;
  input.focus();
  panel.openPreferences();
  assert.equal(root.activeElement, input);
  assert.equal(root.querySelectorAll('dialog[open]').length, 1);
  panel.toggle();
  assert.equal(root.querySelector('dialog'), null);
  panel.toggle();
  assert.equal(root.querySelector('[aria-selected=true]')!.textContent, '功能');
  panel.openPreferences();
  assert.equal(root.querySelector('[aria-selected=true]')!.textContent, '快捷键与偏好');
});
