import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import history from './history.ts';

const CHAT = '11111111-2222-4333-8444-555555555555';
const MESSAGE = '00000000-0000-4000-8000-000000000001';

/** 只有一条提问的对话。返回官网自己的编辑按钮有没有收到点击。 */
async function editFirstMessage(t: TestContext, query: string) {
  const browser = new Browser({ url: `https://chatgpt.com/c/${CHAT}${query}` });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = `<main data-app-shell-active-page="true">
    <div data-chatgpt-search-unit-key="one:user" data-chatgpt-search-message-ids="${MESSAGE}">
      <button aria-label="Edit message"></button>
    </div></main>`;
  const lifetime = new win.AbortController();
  t.after(() => lifetime.abort());
  const ctx: FeatureContext = {
    win,
    doc,
    signal: lifetime.signal,
    onCleanup() {},
    notify() {},
    report() {},
    diagnose() {},
    settings: { get: (_key, fallback) => fallback, set() {}, watch: () => () => {} },
  };
  history.start(ctx);
  let reached = false;
  const pencil = doc.querySelector('button')!;
  pencil.addEventListener('click', () => {
    reached = true;
  });
  const click = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  Object.defineProperty(click, 'isTrusted', { value: true });
  pencil.dispatchEvent(click);
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { reached, link: !!doc.querySelector('[data-toolbox-history-link]') };
}

test('临时对话没有历史可读，编辑直接交给官网，不给会丢掉对话的重新载入链接', async (t) => {
  assert.deepEqual(await editFirstMessage(t, '?temporary-chat=true'), {
    reached: true,
    link: false,
  });
});

test('普通对话编辑最早一条时仍先核对位置，读不到就给定位链接', async (t) => {
  assert.deepEqual(await editFirstMessage(t, ''), { reached: false, link: true });
});
