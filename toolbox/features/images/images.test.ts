import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window as DomWindow } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { matchesShortcut } from '../../core/shortcuts.ts';
import features from './index.ts';

async function fixture(id: string, html: string) {
  const w = new DomWindow({ url: 'https://chatgpt.com/c/test-images' });
  const win = w as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = html;
  const abort = new win.AbortController();
  const resources: Array<() => void> = [];
  const ctx: FeatureContext = {
    win,
    doc,
    signal: abort.signal,
    onCleanup: (fn) => {
      resources.push(fn);
    },
    settings: { get: (_key, fallback) => fallback, set: () => {}, watch: () => () => {} },
    diagnose: () => {},
    notify: () => {},
    report: (_where, message) => assert.fail(message),
  };
  const feature = features.find((item) => item.id === id)!;
  const stop = feature.start(ctx);
  return {
    win,
    doc,
    async end() {
      abort.abort();
      if (stop) stop();
      resources.reverse().forEach((fn) => fn());
      await w.happyDOM.close();
    },
  };
}

function visible(img: HTMLImageElement) {
  const win = img.ownerDocument.defaultView!;
  Object.defineProperties(img, {
    getBoundingClientRect: { value: () => new win.DOMRect(20, 40, 320, 240) },
    getClientRects: { value: () => [new win.DOMRect(20, 40, 320, 240)] },
    naturalWidth: { value: 800 },
    naturalHeight: { value: 600 },
    complete: { value: true },
  });
}

const image = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=';

test('从正文点开原图，键盘可缩放复位，翻页不继承缩放，Escape 恢复焦点', async () => {
  const env = await fixture(
    'image-viewer',
    `<main data-app-shell-active-page="true"><article data-turn-key="one">
    <img tabindex="0" src="${image}#one"><img src="${image}#two"></article></main>`,
  );
  try {
    const [one, two] = Array.from(env.doc.querySelectorAll('img')) as [
      HTMLImageElement,
      HTMLImageElement,
    ];
    [one, two].forEach(visible);
    one.focus();
    one.click();
    const root = env.doc.querySelector('[data-toolbox-image-viewer]')!.shadowRoot!;
    const dialog = root.querySelector('dialog')!;
    assert.equal(dialog.open, true);
    assert.equal(root.querySelector('img')?.src, one.src);
    let sent = false;
    env.doc.addEventListener(
      'keydown',
      (event) => {
        if (matchesShortcut(event, 'Meta+Enter')) sent = true;
      },
      { capture: true },
    );
    dialog.dispatchEvent(
      new env.win.KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        metaKey: true,
        bubbles: true,
        composed: true,
      }),
    );
    assert.equal(sent, false);
    const key = (value: string) =>
      dialog.dispatchEvent(new env.win.KeyboardEvent('keydown', { key: value, bubbles: true }));
    key('+');
    assert.equal(root.querySelector<HTMLOutputElement>('.zoom')?.value, '125%');
    key('0');
    assert.equal(root.querySelector<HTMLOutputElement>('.zoom')?.value, '100%');
    key('=');
    key('ArrowRight');
    assert.equal(root.querySelector('img')?.src, one.src);
    key('0');
    key('ArrowRight');
    assert.equal(root.querySelector('img')?.src, two.src);
    assert.equal(root.querySelector<HTMLOutputElement>('.zoom')?.value, '100%');
    assert.equal(root.querySelector<HTMLButtonElement>('[data-command="next"]')?.hidden, true);
    key('Escape');
    assert.equal(env.doc.querySelector('[data-toolbox-image-viewer]'), null);
    assert.equal(env.doc.activeElement, one);
  } finally {
    await env.end();
  }
});

test('点官网生成图仍由官网处理，悬停按钮进入查看器，关闭后焦点回到官网按钮', async () => {
  const env = await fixture(
    'image-viewer',
    `<main><article data-turn-key="one"><div data-web-image-tile="true"><button><img src="${image}"></button><button id="edit">Edit</button></div></article></main>`,
  );
  try {
    const img = env.doc.querySelector('img')!;
    visible(img);
    const native = env.doc.querySelector('button')!;
    let clicks = 0;
    native.onclick = () => {
      clicks++;
    };
    img.click();
    assert.equal(clicks, 1);
    assert.equal(env.doc.querySelector('[data-toolbox-image-viewer]'), null);
    const over = (el: Element) =>
      el.dispatchEvent(new env.win.PointerEvent('pointerover', { bubbles: true }));
    const entry = () => env.doc.querySelector('[data-toolbox-ui="image-viewer-entry"]');
    over(env.doc.querySelector('#edit')!);
    assert.ok(entry());
    over(env.doc.body);
    assert.equal(entry(), null);
    over(img);
    entry()!.shadowRoot!.querySelector('button')!.click();
    assert.equal(entry(), null);
    const dialog = env.doc
      .querySelector('[data-toolbox-image-viewer]')!
      .shadowRoot!.querySelector('dialog')!;
    dialog.dispatchEvent(new env.win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(env.doc.activeElement, native);
  } finally {
    await env.end();
  }
});

test('Sketch 铺满后第一次 Escape 只还原，不会关掉官网弹窗，画布始终是同一个', async () => {
  const env = await fixture('sketch-fullscreen', '');
  try {
    const dialog = env.doc.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.innerHTML = '<canvas role="application"></canvas>';
    const canvas = dialog.querySelector('canvas')!;
    env.doc.body.append(dialog);
    await new Promise<void>((resolve) => env.win.requestAnimationFrame(() => resolve()));
    let closed = 0;
    env.doc.addEventListener('keydown', () => {
      closed++;
    });
    const escape = () =>
      canvas.dispatchEvent(
        new env.win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
    dialog.querySelector<HTMLButtonElement>('[data-cgt-sketch-toggle]')!.click();
    assert.equal(dialog.hasAttribute('data-cgt-sketch-full'), true);
    escape();
    assert.equal(dialog.hasAttribute('data-cgt-sketch-full'), false);
    assert.equal(closed, 0);
    escape();
    assert.equal(closed, 1);
    assert.equal(dialog.querySelector('canvas'), canvas);
  } finally {
    await env.end();
  }
  assert.equal(env.doc.querySelector('[data-cgt-sketch-toggle]'), null);
});
