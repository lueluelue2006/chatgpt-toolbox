import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { ReadingSurface } from '../../site/reading-position.ts';
import { clickSubmit, onComposerSubmit } from '../../site/sending/submit-gesture.ts';
import { SendFollower } from './follow-send.ts';

function page(t: TestContext, path: string, html: string) {
  const browser = new TestWindow({ url: 'https://chatgpt.com' + path });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = `<main data-app-shell-active-page="true"><div id="host">${html}</div></main>`;
  const host = doc.querySelector<HTMLElement>('#host')!;
  Object.defineProperties(host, {
    getBoundingClientRect: { value: () => new win.DOMRect(0, 0, 640, 500) },
    scrollTo: { value: ({ top }: ScrollToOptions) => (host.scrollTop = top ?? 0) },
  });
  const surface: ReadingSurface = { page: doc.querySelector('main')!, host, route: path };
  return { win, doc, host, surface };
}

test('亲手发送后等官网把新问题滚到位再锁，中途停顿半秒不算到位', (t) => {
  const { doc, host, surface } = page(t, '/c/one', '<article data-turn-key="old"></article>');
  const follower = new SendFollower(doc);
  assert.equal(follower.waiting(surface, 0), null);
  follower.submitted(false, 0);
  assert.equal(follower.waiting(surface, 100), null);
  host.insertAdjacentHTML('beforeend', '<article data-turn-key="new"></article>');
  let now = 200;
  const tick = (top: number) => {
    host.scrollTop = top;
    now += 120;
    return follower.waiting(surface, now);
  };
  assert.equal(tick(10), 120);
  for (let i = 0; i < 4; i++) assert.equal(tick(60), 120);
  for (let i = 0; i < 7; i++) assert.equal(tick(200), 120);
  let rest = 0;
  while (tick(200) !== null) rest++;
  assert.ok(rest < 3);
  // 到位以后回复继续变长，不会再次让位。
  assert.equal(tick(260), null);
});

test('队列自动发送、别处发来的消息和过期的动作都不让位，读者自己滚动会立刻接管', (t) => {
  const { doc, host, surface } = page(t, '/c/one', '<article data-turn-key="t0"></article>');
  const follower = new SendFollower(doc);
  let count = 0;
  const arrive = () =>
    host.insertAdjacentHTML('beforeend', `<article data-turn-key="t${++count}"></article>`);
  follower.submitted(false, 0);
  follower.submitted(true, 10);
  arrive();
  assert.equal(follower.waiting(surface, 20), null);
  arrive();
  assert.equal(follower.waiting(surface, 30), null);
  follower.submitted(false, 100);
  arrive();
  assert.equal(follower.waiting(surface, 40_000), null);
  follower.submitted(false, 50_000);
  arrive();
  assert.equal(follower.waiting(surface, 50_100), 120);
  follower.cancel();
  assert.equal(follower.waiting(surface, 50_200), null);
});

test('Dot 跟着回复往下走，自己那条到了标题栏下面就停住', (t) => {
  const { win, doc, host, surface } = page(
    t,
    '/dots/a~b',
    '<article class="message-row self" data-message-id="m1"></article>',
  );
  const follower = new SendFollower(doc);
  follower.submitted(false, 0);
  // 对方的新消息不算自己发出的。
  host.insertAdjacentHTML('beforeend', '<article data-message-id="r0"></article>');
  assert.equal(follower.waiting(surface, 50), null);
  host.insertAdjacentHTML('beforeend', '<article class="self" data-message-id="m2"></article>');
  const own = host.querySelector('[data-message-id="m2"]')!;
  own.getBoundingClientRect = () => new win.DOMRect(0, 400 - host.scrollTop, 300, 50);
  assert.equal(follower.waiting(surface, 100), Infinity);
  host.scrollTop = 250;
  assert.equal(follower.waiting(surface, 5000), Infinity);
  host.scrollTop = 420;
  assert.equal(follower.waiting(surface, 9000), null);
  assert.equal(own.getBoundingClientRect().top, 64);
});

test('发送动作区分亲手点击和队列代点，Dot 没有表单也能识别', (t) => {
  const { win, doc } = page(t, '/dots/a~b', '<div data-composer-body><button>Send</button></div>');
  const abort = new win.AbortController();
  const seen: boolean[] = [];
  onComposerSubmit(doc, abort.signal, 'reading', (byQueue) => seen.push(byQueue));
  const button = doc.querySelector('button')!;
  button.click();
  clickSubmit(doc, true, () => button.click());
  button.click();
  abort.abort();
  button.click();
  assert.deepEqual(seen, [false, true, false]);
});
