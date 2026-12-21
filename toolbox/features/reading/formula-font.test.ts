import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { FORMULA_FAMILY, handwrittenFormula } from '../../site/formula-style.ts';
import { DOT_MESSAGES } from '../../site/header.ts';
import formulaFont from './formula-font.ts';

const settle = () => new Promise((resolve) => setImmediate(resolve));

/** happy-dom 没有字体接口和空闲回调。这里记录登记了哪些字体，并由测试决定何时空闲。 */
function page(loadFont: () => Promise<void> = () => Promise.resolve()) {
  const browser = new Browser({ url: 'https://chatgpt.com/c/test-formula' });
  const win = browser as unknown as Window & typeof globalThis;
  const added = new Set<{ family: string }>();
  const idle = new Map<number, () => void>();
  class FontFace {
    family: string;
    look: FontFaceDescriptors | undefined;
    constructor(family: string, data: Uint8Array, look?: FontFaceDescriptors) {
      this.family = family;
      this.look = look;
      // woff2 文件的固定开头。打包或测试钩子把内容转坏时，这里会先发现。
      assert.equal(Buffer.from(data.subarray(0, 4)).toString('latin1'), 'wOF2');
    }
    load = loadFont;
  }
  Object.assign(win, {
    FontFace,
    requestIdleCallback: (run: () => void) => idle.set(idle.size + 1, run).size,
    cancelIdleCallback: (id: number) => idle.delete(id),
  });
  Object.defineProperty(win.document, 'fonts', { value: added });
  const abort = new win.AbortController();
  const cleanup: (() => void)[] = [];
  const reports: string[] = [];
  const ctx: FeatureContext = {
    win,
    doc: win.document,
    signal: abort.signal,
    onCleanup: (fn) => void cleanup.push(fn),
    settings: { get: (_key, fallback) => fallback, set() {}, watch: () => () => {} },
    notify() {},
    diagnose() {},
    report: (_area, detail) => void reports.push(detail),
  };
  return {
    added,
    reports,
    idle,
    start: () => formulaFont.start(ctx),
    becomeIdle: () => [...idle.values()].forEach((run) => run()),
    stop() {
      abort.abort();
      while (cleanup.length) cleanup.pop()!();
    },
    styles: () => [...win.document.querySelectorAll('style')].map((style) => style.textContent),
    close: () => browser.happyDOM.close(),
  };
}

test('字体全部就绪后才换样式，关闭后全部收回', async () => {
  const p = page();
  p.start();
  assert.equal(p.added.size, 0);
  p.becomeIdle();
  await settle();
  const families = new Set([...p.added].map((face) => face.family));
  assert.deepEqual(families, new Set(Object.values(FORMULA_FAMILY)));
  assert.equal(p.styles().length, 1);
  p.stop();
  assert.equal(p.added.size, 0);
  assert.equal(p.styles().length, 0);
  await p.close();
});

test('每条样式都排除 Dot，Dot 里的公式保持官网字体', () => {
  const selectors = [...handwrittenFormula.matchAll(/([^{}]+)\{[^}]*\}/g)].map((rule) => rule[1]!);
  assert.ok(selectors.length > 10);
  for (const selector of selectors)
    assert.ok(selector.includes(`:not(${DOT_MESSAGES} *)`), selector);
});

test('有一个字体坏了就整体保持官网字体，并留下诊断', async () => {
  let count = 0;
  const p = page(() => (++count === 3 ? Promise.reject(new Error('字体损坏')) : Promise.resolve()));
  p.start();
  p.becomeIdle();
  await settle();
  assert.equal(p.added.size, 0);
  assert.equal(p.styles().length, 0);
  assert.deepEqual(p.reports, ['字体损坏']);
  p.stop();
  await p.close();
});

test('还没轮到加载或加载途中关闭，都不会再改动页面', async () => {
  const early = page();
  early.start();
  early.stop();
  assert.equal(early.idle.size, 0);
  await early.close();

  const during = page();
  during.start();
  during.becomeIdle();
  during.stop();
  await settle();
  assert.equal(during.added.size, 0);
  assert.equal(during.styles().length, 0);
  await during.close();
});
