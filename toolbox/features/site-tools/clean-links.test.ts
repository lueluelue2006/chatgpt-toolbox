import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import cleanLinks from './clean-links.ts';

const original = 'https://libertycity.net/files/test?lang=en&utm_source=chatgpt.com#files';
const expected = 'https://libertycity.net/files/test?lang=en#files';

/** 浏览器写入端均指向本次测试的内存；连接实际系统剪贴板会覆盖使用者已复制的内容。 */
async function withPage(
  run: (ctx: FeatureContext, start: () => void, stop: () => void) => Promise<void>,
) {
  const browser = new Browser({ url: 'https://chatgpt.com/c/test-links' });
  const win = browser as unknown as Window & typeof globalThis;
  const abort = new win.AbortController();
  const cleanup: Array<() => void> = [];
  const ctx: FeatureContext = {
    win,
    doc: win.document,
    signal: abort.signal,
    onCleanup(fn) {
      cleanup.push(fn);
    },
    settings: { get: (_key, fallback) => fallback, set() {}, watch: () => () => {} },
    notify() {},
    diagnose() {},
    report: (_area, detail) => assert.fail(detail),
  };
  const stop = () => {
    abort.abort();
    while (cleanup.length) cleanup.pop()!();
  };
  try {
    await run(ctx, () => cleanLinks.start(ctx), stop);
  } finally {
    stop();
    await browser.happyDOM.close();
  }
}

test('链接预览 Copy 支持普通浮层、键盘和官网重绘，独立于上一次鼠标悬停', async () => {
  await withPage(async ({ doc, win }, start, stop) => {
    const seen: string[] = [];
    const clipboard = {
      writeText: async (value: string) => {
        seen.push(value);
      },
    };
    const native = clipboard.writeText;
    Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: clipboard });
    doc.body.innerHTML =
      '<div data-markdown-text-style="assistant-message"><pre><button>Copy</button></pre></div>' +
      '<div id="preview"><a></a><button title="Copy"><span></span></button></div>';
    const a = doc.querySelector('a')!;
    a.href = original;
    a.innerHTML =
      '<span>https://libertycity.net/files/test?lang=en&amp;ut</span><b>m_source=chatgpt.com</b><i>#files</i>';
    start();
    const button = doc.querySelector<HTMLButtonElement>('#preview button')!;
    const code = doc.querySelector<HTMLButtonElement>('pre button')!;
    button.querySelector('span')!.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
    await clipboard.writeText(original);
    assert.equal(seen.at(-1), expected);
    button.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await clipboard.writeText(original.replace('/test?', '/unrelated?'));
    assert.equal(seen.at(-1), original.replace('/test?', '/unrelated?'));
    code.click();
    await clipboard.writeText(original);
    assert.equal(seen.at(-1), original);
    a.dispatchEvent(new win.MouseEvent('pointerover', { bubbles: true }));
    const icon = doc.createElement('span');
    doc.body.append(icon);
    icon.click();
    await clipboard.writeText(original);
    assert.equal(seen.at(-1), expected);
    assert.equal(a.href, expected);
    assert.equal(a.textContent, expected);
    assert.equal(a.querySelector('i')?.textContent, '#files');
    a.innerHTML = '<span>https://libertycity.net/files/test?</span><b>utm_source=x</b>';
    await new Promise((resolve) => setTimeout(resolve, 12));
    assert.equal(a.textContent, 'https://libertycity.net/files/test');
    stop();
    assert.equal(a.href, original);
    assert.equal(a.textContent, 'https://libertycity.net/files/test?utm_source=x');
    assert.equal(clipboard.writeText, native);
  });
});

test('卡片按钮、来源和脱离文档的链接保留原生打开方式及跳转服务', async () => {
  await withPage(async ({ win, doc }, start, stop) => {
    const play =
      'https://play.google.com/store/apps/details?id=com.example.app&utm_source=chatgpt.com&hl=de';
    const target = play.replace('&utm_source=chatgpt.com', '');
    const wrapper = (u: string) =>
      'https://example.org/redirect?target=' + encodeURIComponent(u) + '&type=web';
    const calls: unknown[][] = [];
    win.open = (...args) => {
      calls.push(args);
      return null;
    };
    const ap = win.HTMLAnchorElement.prototype;
    Object.defineProperty(ap, 'click', {
      configurable: true,
      value(this: HTMLAnchorElement) {
        calls.push([this.href, this.target]);
      },
    });
    doc.body.innerHTML =
      '<button data-d-component="button" data-block>打开 PDALife 下载页面</button>' +
      '<div role="dialog"><button data-d-component="pressable">Apps on Google Play</button></div>';
    const [card, source] = doc.querySelectorAll('button');
    card!.onclick = () => {
      win.open('https://pdalife.com/game?utm_source=chatgpt.com#download', '_blank', 'noopener');
    };
    source!.onclick = () => {
      win.open(new URL(wrapper(play)), '_self');
    };
    start();
    card!.click();
    source!.click();
    const a = doc.createElement('a');
    a.href = play;
    a.target = '_blank';
    a.click();
    assert.equal(a.href, play);
    assert.deepEqual(calls, [
      ['https://pdalife.com/game#download', '_blank', 'noopener'],
      [wrapper(target), '_self', undefined],
      [target, '_blank'],
    ]);
    const cached = win.open;
    stop();
    cached.call(win, play, '_blank');
    assert.equal(calls.at(-1)?.[0], play);
  });
});

test('原生 Clipboard API 拒绝后，临时文本框的 copy 仍按同一次链接操作清理', async () => {
  await withPage(async ({ win, doc }, start) => {
    const clipboard = {
      writeText: async (_: string) => {
        throw new Error('无写入权限');
      },
    };
    Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: clipboard });
    doc.body.innerHTML =
      '<div role="dialog"><button aria-label="Copy URL"></button></div><textarea></textarea>';
    start();
    doc.querySelector('button')!.click();
    await assert.rejects(clipboard.writeText(original));
    const tmp = doc.querySelector('textarea')!;
    tmp.value = original;
    tmp.focus();
    tmp.select();
    const data = new win.DataTransfer();
    data.setData('text/html', '<a href="' + original + '">LibertyCity</a>');
    const e = new win.Event('copy', { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'clipboardData', { value: data });
    tmp.dispatchEvent(e);
    assert.equal(e.defaultPrevented, true);
    assert.equal(data.getData('text/plain'), expected);
    assert.match(data.getData('text/html'), /lang=en#files/);
  });
});
