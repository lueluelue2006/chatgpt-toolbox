import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { watchModelSurface } from './watch.ts';

test('转录和草稿的文字重绘不会刷新模型，原生控件的替换与状态变化仍会刷新', async (t) => {
  const browser = new TestWindow();
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = `<main data-app-shell-active-page="true">
    <form data-composer-placement="thread">
      <div data-composer-markdown contenteditable="true"><p></p></div>
      <div data-dictation-recording-controls><span></span></div>
      <button data-composer-navigation-target="reasoning"></button>
    </form>
  </main>`;
  const scope = new win.AbortController();
  t.after(async () => {
    scope.abort();
    await browser.happyDOM.close();
  });
  let updates = 0;
  watchModelSurface(doc, scope.signal, () => {
    updates++;
  });
  await browser.happyDOM.waitUntilComplete();
  assert.equal(updates, 1);
  async function change(expected: number, mutate: () => void) {
    const before = updates;
    mutate();
    await browser.happyDOM.waitUntilComplete();
    assert.equal(updates - before, expected);
  }
  const transcript = doc.querySelector('[data-dictation-recording-controls] span')!;
  const draft = doc.querySelector('[data-composer-markdown] p')!;
  await change(0, () => {
    transcript.textContent = '转录中的文字';
  });
  await change(0, () => {
    const next = doc.createElement('span');
    next.textContent = '修正后的转录';
    transcript.replaceChildren(next);
  });
  await change(0, () => {
    draft.replaceChildren('草稿', doc.createElement('br'));
  });
  const original = doc.querySelector<HTMLButtonElement>('button')!;
  const button = original.cloneNode() as HTMLButtonElement;
  await change(1, () => original.replaceWith(button));
  await change(1, () => {
    button.disabled = true;
  });
  await change(1, () => button.setAttribute('aria-expanded', 'true'));

  // 官网若在录音界面挂载语音模式按钮，仍须识别新增、原生状态变化和卸载。
  const voice = doc.createElement('div');
  voice.innerHTML = '<button aria-label="End Voice"></button>';
  await change(1, () => transcript.append(voice));
  await change(1, () => voice.firstElementChild!.setAttribute('aria-disabled', 'true'));
  await change(1, () => voice.remove());
  await change(1, () =>
    doc.querySelector('main')!.setAttribute('data-app-shell-active-page', 'false'),
  );
});
