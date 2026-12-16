import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window as DomWindow } from 'happy-dom';
import { besideCorner } from '../../core/corner.ts';
import type { FeatureContext } from '../../core/feature.ts';
import navigator from './index.ts';

test('从正常功能入口可打开目录、筛选、返回，并在关闭功能时拆除整个界面', async () => {
  const page = new DomWindow({ url: 'https://chatgpt.com/c/fixture' });
  const win = page as unknown as Window & typeof globalThis;
  const stop = new win.AbortController();
  const cleanups: (() => void)[] = [];
  const ctx: FeatureContext = {
    doc: win.document,
    win,
    signal: stop.signal,
    onCleanup(fn) {
      cleanups.push(fn);
    },
    settings: {
      get: <T>(_: string, fallback: T): T => fallback,
      set() {},
      watch: () => () => undefined,
    },
    notify() {},
    report() {},
    diagnose() {},
  };
  try {
    ctx.doc.body.innerHTML =
      '<main data-app-shell-active-page="true">' +
      '<div data-turn-key="first"><div data-user-message-bubble="true">出发</div></div>' +
      '<div data-turn-key="second"><div data-markdown-text-style="assistant-message">抵达</div></div></main>';
    navigator.start(ctx);
    const root = ctx.doc.querySelector('[data-cgt-navigator]')!.shadowRoot!;
    const box = root.querySelector<HTMLElement>('[aria-label="对话导航"]')!;
    assert.equal(box.hidden, true);
    // 右上角的临时按钮靠这个宽度让开目录：展开时让得更多，功能关闭后归零。
    let taken = 0;
    cleanups.unshift(besideCorner((width) => (taken = width)));
    const folded = taken;
    assert.ok(folded > 0);
    navigator.actions[0]!.run(ctx);
    assert.equal(box.hidden, false);
    assert.ok(taken > folded + 100);
    assert.equal(box.querySelectorAll('button.entry').length, 2);
    box.querySelector<HTMLButtonElement>('button[aria-label="筛选条目"]')!.click();
    const field = box.querySelector<HTMLInputElement>('input[aria-label="筛选条目"]')!;
    assert.equal(field.parentElement?.hidden, false);
    field.value = '抵达';
    field.dispatchEvent(new win.Event('input', { bubbles: true }));
    assert.equal(box.querySelectorAll('button.entry').length, 1);
    assert.match(box.querySelector('button.entry')!.textContent ?? '', /抵达/);
    // 返回键始终占着位置。它要是跳转后才出现，列表会在鼠标底下移动。
    const back = box.querySelector<HTMLButtonElement>('button[aria-label="回到刚才读到的位置"]')!;
    assert.equal(back.disabled, true);
    box.querySelector<HTMLButtonElement>('button.entry')!.click();
    await Promise.resolve();
    assert.equal(back.disabled, false);
    stop.abort();
    for (const cleanup of cleanups.reverse()) cleanup();
    assert.equal(taken, 0);
    assert.equal(ctx.doc.querySelector('[data-cgt-navigator]'), null);
  } finally {
    await page.happyDOM.abort();
  }
});
