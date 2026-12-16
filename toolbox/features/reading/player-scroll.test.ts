import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import { PlayerScroll } from './player-scroll.ts';

test('播放器滚轮与本时间线的同向滚动可以先后到达，单一信号不会交出旧锚', (t) => {
  const win = new Browser({
    url: 'https://chatgpt.com/c/example',
    settings: { disableIframePageLoading: true },
  });
  t.after(() => win.happyDOM.close());
  const doc = win.document as unknown as Document;
  doc.body.innerHTML =
    '<main data-app-shell-active-page="true"><section><article data-turn-key="1"><iframe></iframe></article></section></main>';
  const host = doc.querySelector('section')!;
  const page = doc.querySelector('main')!;
  const frame = doc.querySelector('iframe')!;
  frame.src = 'https://www.youtube.com/embed/example';
  // 离线测试不载入第三方文档。父页只用 WindowProxy 的对象身份核对来源。
  const source = {} as Window;
  Object.defineProperty(frame, 'contentWindow', { value: source });
  const box = (top: number, height: number) => new win.DOMRect(0, top, 600, height) as DOMRect;
  host.getBoundingClientRect = () => box(0, 400);
  frame.getBoundingClientRect = () => box(220 - host.scrollTop, 200);
  const surface = { page, host, route: 'example' };
  const events = new PlayerScroll();
  events.bind(surface);
  const message = (
    dir: 'up' | 'down',
    now: number,
    origin = 'https://www.youtube.com',
    from: Window | null = source,
  ) =>
    events.message(
      { data: 'cgt:youtube-wheel:' + dir, origin, source: from } as MessageEvent,
      () => surface,
      now,
    );
  const moved = (top: number, now: number) => {
    host.scrollTop = top;
    return events.moved(surface, now, false);
  };

  assert.equal(message('down', 5), false);
  assert.equal(moved(80, 10), true);
  events.clear();
  assert.equal(moved(10, 20), false);
  assert.ok(events.correctionDelay(25) > 0);
  assert.equal(message('up', 30, 'https://example.org'), false);
  assert.equal(message('up', 30, 'https://www.youtube.com', doc.defaultView), false);
  assert.equal(message('up', 30), true);
  events.clear();

  assert.equal(moved(50, 100), false);
  assert.equal(moved(70, 160), false);
  assert.equal(events.correctionDelay(201), 0);
  assert.equal(message('up', 280), false);
  assert.equal(moved(72, 285), false);
  assert.equal(moved(69, 290), false);
  events.clear();
  // 进度滑块的实机滚轮先到，Chrome 约 480ms 后才移动外部时间线。
  assert.equal(message('down', 400), false);
  assert.equal(moved(82, 880), true);
  events.clear();
  assert.equal(message('up', 900), false);
  assert.equal(moved(70, 2000), false);
  events.clear();
  // 切页或卸载播放器后，旧内容发来的消息不能给新时间线让路。
  page.setAttribute('data-app-shell-active-page', 'false');
  assert.equal(message('down', 2010), false);
  assert.equal(moved(82, 2020), false);
  frame.remove();
  assert.equal(message('down', 2030), false);
});
