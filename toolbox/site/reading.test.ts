import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { readReadingFrame } from './reading.ts';
import { affectsReadingLayout } from './reading-position.ts';

test('页底转录与草稿更新不需重新定位正文，历史编辑和整个底栏的替换仍会唤醒阅读锁', async (t) => {
  const browser = new TestWindow({ url: 'https://chatgpt.com/c/reading-test' });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML =
    '<main><article data-turn-key="one"><form><span></span></form></article><form data-composer-placement="thread"><div data-dictation-recording-controls><span></span></div></form></main>';
  const page = doc.querySelector('main')!;
  const observer = new win.MutationObserver(() => {});
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true });
  const changed = () => observer.takeRecords().some((record) => affectsReadingLayout(page, record));
  const composer = page.querySelector('form[data-composer-placement]')!;
  composer.querySelector('span')!.textContent = '实时转录';
  assert.equal(changed(), false);
  page.querySelector('article span')!.textContent = '编辑后的文字';
  assert.equal(changed(), true);
  composer.replaceWith(composer.cloneNode(true));
  assert.equal(changed(), true);
  doc.body.setAttribute('data-app-shell-active-page', 'true');
  assert.equal(changed(), true);
  observer.disconnect();
});

test('同一轮的官网阶段和实际回答可以同时出现，用户内容里的文字不能伪造状态', async () => {
  const browser = new TestWindow({ url: 'https://chatgpt.com/c/reading-test' });
  try {
    const win = browser as unknown as Window & typeof globalThis;
    const doc = win.document;
    doc.body.innerHTML =
      '<main data-app-shell-active-page="true"><article data-turn-key="turn">' +
      '<section data-talvt-turn-state="running"><div data-conversation-role="user"><span data-user-message-bubble="true">Thinking</span></div>' +
      '<div data-conversation-role="assistant"><span class="phase"></span><div data-markdown-text-style="assistant-message">' +
      '正在生成图片</div></div></section></article></main>';
    const label = doc.querySelector('.phase')!;
    const initial = readReadingFrame(doc);
    assert.equal(initial.output, true);
    assert.equal(initial.thinking, false);
    assert.equal(initial.imagePending, false);
    label.textContent = 'Thinking';
    assert.equal(readReadingFrame(doc).thinking, true);
    label.textContent = 'Creating image';
    assert.equal(readReadingFrame(doc).imagePending, true);
    label.textContent = 'Thinking';
    doc.querySelector('[data-talvt-turn-state]')!.setAttribute('data-talvt-turn-state', 'complete');
    assert.equal(readReadingFrame(doc).thinking, false);
  } finally {
    await browser.happyDOM.close();
  }
});
