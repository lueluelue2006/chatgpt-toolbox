import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { startYouTubeWheel, wheelDirection, youtubeEmbed, youtubeOrigin } from './youtube-wheel.ts';

const chat = 'https://chatgpt.com';
const embed = 'https://www.youtube-nocookie.com/embed/synthetic';

function frame(t: TestContext) {
  const browser = new TestWindow({ url: embed });
  t.after(() => browser.happyDOM.close());
  const dom = browser as unknown as Window & typeof globalThis;
  const doc = dom.document;
  doc.body.innerHTML = '<div id="player"><video></video></div>';
  const video = doc.querySelector('video')!;
  const sent: unknown[][] = [];
  const parent = {
    postMessage(data: unknown, origin: string) {
      sent.push([data, origin]);
    },
  };
  const callbacks: (() => void)[] = [];
  const listeners: ((event: WheelEvent) => void)[] = [];
  const fake = {
    location: { href: embed, ancestorOrigins: [chat] },
    top: parent as object,
    parent: parent as object,
    document: doc,
    Element: dom.Element,
    getComputedStyle: dom.getComputedStyle.bind(dom),
    addEventListener(
      type: string,
      listen: (event: WheelEvent) => void,
      options: AddEventListenerOptions,
    ) {
      assert.equal(type, 'wheel');
      assert.equal(options.passive, true);
      listeners.push(listen);
    },
    setTimeout(check: () => void) {
      callbacks.push(check);
      return callbacks.length;
    },
  };
  function wheel(deltaY: number, extra: Partial<WheelEvent> = {}, target: Element = video) {
    const path: EventTarget[] = [];
    for (let node: Element | null = target; node; node = node.parentElement) path.push(node);
    const event = {
      isTrusted: true,
      defaultPrevented: false,
      deltaY,
      deltaX: 0,
      deltaZ: 0,
      composedPath: () => path,
      ...extra,
    };
    for (const listen of listeners) listen(event as WheelEvent);
    return event;
  }
  return {
    fake,
    doc,
    listeners,
    video,
    sent,
    wheel,
    start: () => startYouTubeWheel(fake as unknown as Window & typeof globalThis),
    flush: () => callbacks.splice(0).forEach((check) => check()),
  };
}

test('只识别官方 HTTPS 嵌入地址及两种滚轮方向消息', () => {
  assert.equal(youtubeEmbed(embed + '?autoplay=1'), true);
  assert.equal(youtubeEmbed('https://www.youtube.com/embed/videoseries?list=example'), true);
  assert.equal(youtubeOrigin('https://www.youtube.com'), true);
  for (const raw of [
    'http://www.youtube.com/embed/x',
    'https://www.youtube.com/watch?v=x',
    'https://www.youtube.com.example.org/embed/x',
    'https://www.youtube.com:7890/embed/x',
    '/embed/x',
  ])
    assert.equal(youtubeEmbed(raw), false);
  assert.deepEqual(
    ['cgt:youtube-wheel:up', 'cgt:youtube-wheel:down', 'up', null, {}].map(wheelDirection),
    [-1, 1, 0, 0, 0],
  );
});

test('只在 ChatGPT 的直接子播放器注册一次，来源不可核实时跳过', (t) => {
  const { fake, doc, listeners, start } = frame(t);
  const parent = fake.parent;
  fake.top = {};
  start();
  fake.top = fake.parent = fake;
  start();
  fake.top = fake.parent = parent;
  fake.location.ancestorOrigins = [];
  start();
  Object.defineProperty(doc, 'referrer', { value: chat + '/c/synthetic' });
  fake.location.ancestorOrigins = ['https://other.example'];
  start();
  fake.location.ancestorOrigins = [];
  fake.location.href = 'https://www.youtube.com/watch?v=example';
  start();
  assert.equal(listeners.length, 0);
  fake.location.href = embed;
  start();
  start();
  assert.equal(listeners.length, 1);
});

test('真实纵向滚轮只传方向，忽略被取消、带修饰键、横向及全屏输入', (t) => {
  const { doc, start, wheel, flush, sent } = frame(t);
  start();
  wheel(-100);
  wheel(55, { deltaX: 5 });
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey'])
    wheel(-10, { [modifier]: true });
  wheel(10, { isTrusted: false });
  wheel(0);
  wheel(5, { deltaX: 5 });
  wheel(5, { deltaX: -10 });
  wheel(3, { deltaZ: 5 });
  wheel(Number.NaN);
  wheel(-10, { defaultPrevented: true });
  wheel(-10).defaultPrevented = true;
  flush();
  Object.defineProperty(doc, 'fullscreenElement', { configurable: true, value: doc.body });
  wheel(10);
  flush();
  assert.deepEqual(sent, [
    ['cgt:youtube-wheel:up', chat],
    ['cgt:youtube-wheel:down', chat],
  ]);
});

test('进度条和不能自行滚动的菜单可报告方向，无纵向溢出时跳过样式查询', (t) => {
  const { fake, start, video, wheel, flush, sent } = frame(t);
  start();
  const styles = t.mock.method(fake, 'getComputedStyle');
  const panel = video.parentElement!;
  panel.className = 'ytp-progress-bar';
  panel.setAttribute('role', 'slider');
  wheel(-1);
  panel.className = 'ytp-popup';
  panel.setAttribute('role', 'menu');
  panel.style.overflowY = 'auto';
  panel.style.overscrollBehaviorY = 'contain';
  wheel(1);
  flush();
  assert.equal(styles.mock.callCount(), 0);
  assert.deepEqual(sent, [
    ['cgt:youtube-wheel:up', chat],
    ['cgt:youtube-wheel:down', chat],
  ]);
});

test('可滚动菜单消费当前方向，在边界按 overscroll 设置决定是否报告', (t) => {
  const { fake, start, video, wheel, flush, sent } = frame(t);
  start();
  const styles = t.mock.method(fake, 'getComputedStyle');
  const panel = video.parentElement!;
  panel.setAttribute('role', 'menu');
  panel.style.overflowY = 'auto';
  Object.defineProperties(panel, { clientHeight: { value: 100 }, scrollHeight: { value: 300 } });
  panel.scrollTop = 40;
  wheel(20);
  wheel(-20);
  panel.scrollTop = 0;
  wheel(-20);
  panel.scrollTop = 200;
  wheel(20);
  panel.style.overscrollBehaviorY = 'contain';
  wheel(20);
  panel.style.overscrollBehaviorY = 'auto';
  panel.style.overflowY = 'hidden';
  panel.scrollTop = 40;
  wheel(20);
  flush();
  assert.ok(styles.mock.calls.every((call) => call.arguments[0] === panel));
  assert.deepEqual(sent, [
    ['cgt:youtube-wheel:up', chat],
    ['cgt:youtube-wheel:down', chat],
    ['cgt:youtube-wheel:down', chat],
  ]);
});
