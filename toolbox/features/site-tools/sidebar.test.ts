import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import sidebar from './sidebar.ts';
import search from './search.ts';

function page(t: TestContext): FeatureContext {
  const browser = new Browser({ url: 'https://chatgpt.com/c/test' });
  const win = browser as unknown as Window & typeof globalThis;
  const owner = new win.AbortController();
  const cleanups: Array<() => void> = [];
  t.after(async () => {
    owner.abort();
    cleanups.reverse().forEach((clean) => clean());
    await browser.happyDOM.close();
  });
  return {
    doc: win.document,
    win,
    signal: owner.signal,
    onCleanup: (clean: () => void) => cleanups.push(clean),
    settings: { get: (_key, fallback) => fallback, set() {}, watch: () => () => {} },
    notify() {},
    diagnose() {},
    report: (_area, message) => assert.fail(message),
  };
}
const updated = () => new Promise((resolve) => setTimeout(resolve, 12));

test('搜索分类延迟挂载时默认 Chats；拼音确认、手动选择和再次打开各自生效', async (t) => {
  const ctx = page(t);
  const { doc, win } = ctx;
  search.start(ctx);
  doc.body.innerHTML =
    '<div role="dialog" data-state="open"><input role="combobox" aria-controls="results"><div role="listbox" id="results"></div></div>';
  const dialog = doc.querySelector<HTMLElement>('[role="dialog"]')!;
  const field = dialog.querySelector('input')!;
  field.focus();
  field.dispatchEvent(new win.Event('compositionstart', { bubbles: true }));
  const list = doc.createElement('div');
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Search result types');
  list.innerHTML =
    '<button role="tab" id="search-all-tab" aria-selected="true">All</button><button role="tab" id="search-chats-tab" aria-selected="false">Chats</button>';
  const [all, chats] = Array.from(list.querySelectorAll('button')) as [
    HTMLButtonElement,
    HTMLButtonElement,
  ];
  const clicks: string[] = [];
  list.addEventListener('click', (event) => {
    for (const button of [all, chats])
      button.setAttribute('aria-selected', String(button === event.target));
    clicks.push((event.target as HTMLElement).textContent);
  });
  dialog.append(list);
  await updated();
  assert.deepEqual(clicks, []);
  field.value = '蘑菇';
  field.dispatchEvent(new win.Event('compositionend', { bubbles: true }));
  await updated();
  assert.deepEqual(clicks, ['Chats']);
  assert.equal(doc.activeElement, field);
  assert.equal(field.value, '蘑菇');
  all.click();
  list.remove();
  dialog.append(list);
  await updated();
  assert.deepEqual(clicks, ['Chats', 'All']);
  dialog.dataset.state = 'closed';
  await updated();
  dialog.dataset.state = 'open';
  await updated();
  assert.deepEqual(clicks, ['Chats', 'All', 'Chats']);
});

/** 仿照官网外壳：页面先到，React 稍后接管；隐藏的那一套开关不显示。 */
function shell(ctx: FeatureContext, open: boolean) {
  const { doc, win } = ctx;
  doc.body.innerHTML = `<div data-app-shell-sidebar-open="${open}">
    <button data-app-shell-sidebar-toggle aria-controls="app-shell-sidebar" aria-expanded="true" hidden></button>
    <button data-app-shell-sidebar-toggle aria-controls="app-shell-sidebar" aria-expanded="${open}"></button>
  </div>`;
  const frame = doc.querySelector<HTMLElement>('[data-app-shell-sidebar-open]')!;
  const [hidden, toggle] = [...doc.querySelectorAll('button')] as [
    HTMLButtonElement,
    HTMLButtonElement,
  ];
  Object.defineProperty(win.HTMLElement.prototype, 'checkVisibility', {
    configurable: true,
    value(this: HTMLElement) {
      return !this.hidden;
    },
  });
  hidden.addEventListener('click', () => assert.fail('不能点隐藏的开关'));
  let hydrated = false;
  const set = (next: boolean) => {
    frame.dataset.appShellSidebarOpen = String(next);
    toggle.setAttribute('aria-expanded', String(next));
  };
  toggle.addEventListener('click', () => {
    if (hydrated) set(frame.dataset.appShellSidebarOpen !== 'true');
  });
  return {
    isOpen: () => frame.dataset.appShellSidebarOpen === 'true',
    expand: () => set(true),
    hydrate() {
      hydrated = true;
      Object.assign(toggle, { __reactFiber$test: { memoizedProps: {} } });
    },
  };
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('等官网接管后收起侧栏，此后手动展开保持不变，回到首页再收起', async (t) => {
  const ctx = page(t);
  const native = shell(ctx, true);
  sidebar.start(ctx);
  await updated();
  assert.equal(native.isOpen(), true, '页面还没接管时点击无效，不能提前算作完成');
  native.hydrate();
  await wait(600);
  assert.equal(native.isOpen(), false);
  native.expand();
  await wait(300);
  assert.equal(native.isOpen(), true);
  ctx.win.history.pushState({}, '', '/');
  ctx.win.dispatchEvent(new ctx.win.PopStateEvent('popstate'));
  await wait(300);
  assert.equal(native.isOpen(), false);
});

test('图标列的空白处点不开侧栏，最上面的图标和其他按钮照常可点', (t) => {
  const ctx = page(t);
  const { doc, win } = ctx;
  // 结构取自 2026-12-17 的官网：整列透明按钮是图标列的直接子元素，看得见的开关在里面一层。
  doc.body.innerHTML = `<nav data-app-navigation-rail="true">
    <button id="blank" aria-controls="app-shell-sidebar" aria-label="Show sidebar"></button>
    <div><button id="toggle" data-app-shell-sidebar-toggle aria-controls="app-shell-sidebar"></button></div>
    <button id="new" aria-label="New chat"></button>
  </nav>`;
  sidebar.start(ctx);
  const events = (id: string) => win.getComputedStyle(doc.getElementById(id)!).pointerEvents;
  assert.equal(events('blank'), 'none');
  assert.notEqual(events('toggle'), 'none');
  assert.notEqual(events('new'), 'none');
});
