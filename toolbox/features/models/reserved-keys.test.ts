import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import { onReservedModelKey, reserveModelKeys } from './reserved-keys.ts';

test('四键从窗口捕获；密码框、停用、长按和组合输入均不会放回原生操作', async () => {
  const browser = new Browser({ url: 'https://chatgpt.com/' });
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  const scope = new win.AbortController();
  try {
    reserveModelKeys(win, scope.signal);
    let site = 0;
    const reached = () => {
      site++;
    };
    for (const type of ['keydown', 'keypress', 'keyup']) win.addEventListener(type, reached, true);
    const keys: string[] = [];
    const hit = (target: Element, code: string, opts: KeyboardEventInit = {}, type = 'keydown') =>
      target.dispatchEvent(
        new win.KeyboardEvent(type, {
          code,
          metaKey: true,
          bubbles: true,
          cancelable: true,
          composed: true,
          ...opts,
        }),
      );
    for (const code of ['KeyU', 'KeyI', 'KeyO', 'KeyP']) assert.equal(hit(doc.body, code), false);
    assert.equal(site, 0);
    const off = onReservedModelKey(doc, (key) => {
      keys.push(key);
      return true;
    });
    const input = doc.createElement('input');
    input.type = 'password';
    doc.body.append(input);
    assert.equal(hit(input, 'KeyI'), false);
    assert.deepEqual(keys, []);
    assert.equal(hit(doc.body, 'KeyI'), false);
    assert.equal(hit(doc.body, 'KeyI', { repeat: true }), false);
    assert.equal(hit(doc.body, 'KeyI', {}, 'keypress'), false);
    assert.equal(hit(doc.body, 'KeyI', { metaKey: false }, 'keyup'), false);
    assert.equal(hit(doc.body, 'KeyI', { isComposing: true }), false);
    assert.equal(hit(doc.body, 'Unidentified', { key: 'P' }), false);
    assert.deepEqual(keys, ['Meta+KeyI', 'Meta+KeyP']);
    assert.equal(site, 0);
    for (const extra of [
      { metaKey: false },
      { shiftKey: true },
      { altKey: true },
      { ctrlKey: true },
    ])
      assert.equal(hit(doc.body, 'KeyP', extra), true);
    assert.equal(site, 4);
    off();
    assert.equal(hit(doc.body, 'KeyO'), false);
    scope.abort();
    assert.equal(hit(doc.body, 'KeyO'), true);
  } finally {
    scope.abort();
    await browser.happyDOM.close();
  }
});

test('同源内嵌页共用顶层模型动作，弹窗里的内嵌页只拦截', async () => {
  const browser = new Browser({ url: 'https://chatgpt.com/' });
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  const scope = new win.AbortController();
  try {
    const frame = doc.createElement('iframe');
    frame.srcdoc = '<!doctype html><body></body>';
    doc.body.append(frame);
    reserveModelKeys(win, scope.signal);
    const keys: string[] = [];
    const off = onReservedModelKey(doc, (chord) => {
      keys.push(chord);
      return true;
    });
    const inside = () => {
      const inner = frame.contentDocument!;
      return inner.body.dispatchEvent(
        new inner.defaultView!.KeyboardEvent('keydown', {
          key: 'p',
          code: 'KeyP',
          metaKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    };
    assert.equal(inside(), false);
    const dialog = doc.createElement('div');
    dialog.setAttribute('role', 'dialog');
    doc.body.append(dialog);
    dialog.append(frame);
    // 移入弹窗可能产生一个新的内页文档，浏览器在装载结束时重新登记它。
    frame.dispatchEvent(new win.Event('load'));
    assert.equal(inside(), false);
    assert.deepEqual(keys, ['Meta+KeyP']);
    off();
  } finally {
    scope.abort();
    await browser.happyDOM.close();
  }
});
