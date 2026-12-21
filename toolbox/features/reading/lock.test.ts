import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { findReadingSurface, isReadingJump } from '../../site/reading-position.ts';
import { captureAnchor, holdAnchor } from './anchor.ts';
import { ScrollGestures } from './gestures.ts';
import { startHolding } from './hold.ts';
import readingLock from './lock.ts';

function makePage(t: TestContext) {
  const browser = new TestWindow({ url: 'https://chatgpt.com/c/example' });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML =
    '<main data-app-shell-active-page="true"><div data-app-action-timeline-scroll></div></main>';
  const host = doc.body.querySelector('div')!;
  const box = (top: number, height: number) => new win.DOMRect(0, top, 640, height);
  Object.defineProperties(host, {
    clientHeight: { value: 300 },
    scrollHeight: { configurable: true, value: 1800 },
    scrollTo: {
      configurable: true,
      value: (options: ScrollToOptions) => {
        host.scrollTop = options.top ?? 0;
      },
    },
    getBoundingClientRect: { value: () => box(0, 300) },
  });
  host.scrollTop = 190;
  const sentence = '同一段正文的第二行是稳固的阅读位置。';
  function mount(key: string, lineTop: number) {
    const turn = doc.createElement('article');
    turn.setAttribute('data-turn-key', key);
    turn.setAttribute('data-line', String(lineTop));
    turn.textContent = sentence;
    turn.getBoundingClientRect = () => box(Number(turn.dataset.line) - 40 - host.scrollTop, 96);
    host.replaceChildren(turn);
    return turn;
  }
  const turn = mount('turn-a', 235);
  Object.defineProperties(doc, {
    elementFromPoint: { value: () => host.firstElementChild },
    caretPositionFromPoint: {
      configurable: true,
      value: () => ({ offsetNode: turn.firstChild, offset: 5 }),
    },
  });
  // happy-dom 提供 DOM 和 Range。排版坐标由测试给出，以便精确检验浏览器自动滚动后的纠偏量。
  Object.defineProperty(win.Range.prototype, 'getBoundingClientRect', {
    configurable: true,
    value(this: Range) {
      const parent = this.startContainer.parentElement?.closest<HTMLElement>('article');
      return box(Number(parent?.dataset.line) - host.scrollTop, 18);
    },
  });
  const surface = findReadingSurface(doc, null);
  assert.ok(surface);
  return { win, doc, host, surface, turn, mount };
}

test('流式输出引起网页自动滚动或前文长高时保持同一行', (t) => {
  const { host, surface, turn } = makePage(t);
  const anchor = captureAnchor(surface);
  assert.ok(anchor.quote);
  host.scrollTop = 390;
  assert.equal(holdAnchor(surface, anchor, 10), 'held');
  assert.equal(host.scrollTop, 190);
  turn.dataset.line = '285';
  holdAnchor(surface, anchor, 20);
  assert.equal(host.scrollTop, 240);
});

test('虚拟列表短暂卸载时保留原位置，同键新轮次按原文字纠偏', (t) => {
  const { host, surface, mount } = makePage(t);
  const anchor = captureAnchor(surface);
  mount('other-turn-with-identical-text', 800);
  host.scrollTop = 760;
  assert.equal(holdAnchor(surface, anchor, 100), 'waiting');
  assert.equal(host.scrollTop, 190);
  const newTurn = mount('turn-a', 335);
  newTurn.innerHTML = '<span>同一段正文</span><strong>的第二行是稳固的阅读位置。</strong>';
  assert.equal(holdAnchor(surface, anchor, 450), 'held');
  assert.equal(host.scrollTop, 290);
  assert.ok(newTurn.contains(anchor.line?.point.text ?? null));
});

test('轮次确实换掉后在有限时间内交回当前位置', (t) => {
  const { surface, turn } = makePage(t);
  const anchor = captureAnchor(surface);
  // 官网也可以只改轮次标识，保留同一个 HTML 节点和恰好相同的文字。
  turn.setAttribute('data-turn-key', 'new-branch');
  assert.equal(holdAnchor(surface, anchor, 50), 'waiting');
  assert.equal(holdAnchor(surface, anchor, 1900), 'recapture');
});

test('用户和助手原样复述同一段文字，重挂后仍然锁在助手的回复', (t) => {
  const { doc, surface, turn } = makePage(t);
  const question = doc.createElement('div');
  const answer = doc.createElement('div');
  question.setAttribute('data-user-message-bubble', 'true');
  answer.setAttribute('data-markdown-text-style', 'assistant-message');
  const phrase = '原样复述时不能跳到另外一条消息'.repeat(8);
  question.textContent = phrase;
  answer.textContent = phrase;
  turn.replaceChildren(question, answer);
  Object.defineProperty(doc, 'caretPositionFromPoint', {
    value: () => ({ offsetNode: answer.firstChild, offset: 50 }),
  });
  const anchor = captureAnchor(surface);
  const newAnswer = answer.cloneNode(true) as HTMLElement;
  answer.replaceWith(newAnswer);
  // 用户气泡展开后，助手文字在整轮中的字符序号发生了很大的偏移。
  question.append('展开较早的提示内容。'.repeat(120));
  assert.equal(holdAnchor(surface, anchor, 30), 'held');
  assert.ok(newAnswer.contains(anchor.line?.point.text ?? null));
});

test('手动滚轮、键盘和主动跳转接管滚动，关闭后撤回监听', (t) => {
  const { doc, win, surface, host } = makePage(t);
  const controller = new win.AbortController();
  let userMoves = 0;
  const gesture = new ScrollGestures({ win, doc } as FeatureContext, controller.signal, {
    surface: () => surface,
    yieldFor: () => {
      userMoves += 1;
    },
    scrolled: () => {},
  });
  host.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true, deltaY: 100 }));
  assert.equal(gesture.active, true);
  doc.body.dispatchEvent(
    new win.KeyboardEvent('keydown', { bubbles: true, key: 'End', ctrlKey: true }),
  );
  doc.dispatchEvent(new win.Event('cgt:navigate-reading'));
  const button = doc.createElement('button');
  button.setAttribute('aria-label', 'Scroll to bottom');
  surface.page.append(button);
  assert.equal(isReadingJump(doc, button), true);
  assert.equal(userMoves, 3);
  controller.abort();
  host.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true }));
  assert.equal(userMoves, 3);
});

function controlFrames(win: Window & typeof globalThis) {
  const frames = new Map<number, FrameRequestCallback>();
  let sequence = 0;
  win.requestAnimationFrame = (frame) => {
    frames.set(++sequence, frame);
    return sequence;
  };
  win.cancelAnimationFrame = (id) => {
    frames.delete(id);
  };
  return () => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((frame) => frame(win.performance.now()));
    return pending.length;
  };
}

function startLock(t: TestContext, win: Window & typeof globalThis) {
  t.after(
    startHolding(
      {
        doc: win.document,
        win,
        signal: new win.AbortController().signal,
        onCleanup() {},
        notify() {},
        diagnose() {},
        settings: { get: (_key, fallback) => fallback, set() {}, watch: () => () => {} },
        report: (_area, message) => assert.fail(message),
      },
      false,
    ),
  );
}

test('回复写作块中的上下滚轮交给时间线，编辑光标、页底草稿以及弹窗仍由控件处理', (t) => {
  const { doc, win, host, surface, turn } = makePage(t);
  const controller = new win.AbortController();
  t.after(() => controller.abort());
  let moves = 0;
  new ScrollGestures({ doc, win } as FeatureContext, controller.signal, {
    surface: () => surface,
    yieldFor: () => {
      moves++;
    },
    scrolled() {},
  });
  const block = doc.createElement('div');
  block.setAttribute('contenteditable', 'true');
  block.setAttribute('role', 'textbox');
  block.innerHTML = '<p>回复正文</p>';
  turn.append(block);
  const line = block.firstElementChild!;
  const wheel = (el: Element, dy: number) =>
    el.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true, deltaY: dy, cancelable: true }));
  line.dispatchEvent(new win.KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }));
  assert.equal(moves, 0);
  assert.ok(wheel(line, -350));
  assert.ok(wheel(line, 350));
  assert.equal(moves, 2);
  const footer = doc.createElement('form');
  footer.innerHTML = '<textarea></textarea>';
  host.append(footer);
  wheel(footer.firstElementChild!, -350);
  const dialog = doc.createElement('div');
  dialog.setAttribute('role', 'dialog');
  block.append(dialog);
  wheel(dialog, 350);
  assert.equal(moves, 2);
});

test('页底输入框的滚轮只有在同一时间线短时内确实同向移动时才解除阅读锁', (t) => {
  const { doc, win, surface, host } = makePage(t);
  const form = doc.createElement('form');
  form.setAttribute('data-composer-placement', 'thread');
  form.innerHTML =
    '<div contenteditable="true"><p>草稿</p></div><dialog open><button></button></dialog><nav><button></button></nav>';
  host.append(form);
  const field = form.firstElementChild!;
  const line = field.firstElementChild!;
  const controller = new win.AbortController();
  t.after(() => controller.abort());
  let now = 1000;
  t.mock.method(win.performance, 'now', () => now);
  let reading = surface;
  const gestures = new ScrollGestures({ doc, win } as FeatureContext, controller.signal, {
    surface: () => reading,
    yieldFor() {},
    scrolled() {},
  });
  function wheel(deltaY: number, target: Element = line) {
    gestures.reset();
    host.scrollTop = 160;
    const event = new win.WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    assert.equal(target.dispatchEvent(event), true);
    assert.equal(gestures.active, false);
  }
  function scroll(target: Element, top: number) {
    target.scrollTop = top;
    target.dispatchEvent(new win.Event('scroll'));
  }
  for (const delta of [-40, 40]) {
    wheel(delta);
    scroll(host, 160 + delta);
    assert.equal(gestures.active, true);
  }
  wheel(-40);
  scroll(host, 160);
  assert.equal(gestures.active, false);
  wheel(-40);
  scroll(host, 180);
  scroll(host, 140);
  assert.equal(gestures.active, false);
  wheel(40);
  scroll(field, 20);
  scroll(host, 200);
  assert.equal(gestures.active, false);
  wheel(40);
  now += 100;
  scroll(host, 200);
  assert.equal(gestures.active, false);
  line.addEventListener('wheel', (event) => event.preventDefault(), { once: true });
  const cancelled = new win.WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true });
  assert.equal(line.dispatchEvent(cancelled), false);
  scroll(host, 240);
  assert.equal(gestures.active, false);
  wheel(40);
  reading = { ...surface, host: doc.createElement('div') };
  surface.page.append(reading.host);
  scroll(reading.host, 200);
  assert.equal(gestures.active, false);
  reading = surface;
  wheel(40);
  surface.page.setAttribute('data-app-shell-active-page', 'false');
  scroll(host, 200);
  assert.equal(gestures.active, false);
  surface.page.setAttribute('data-app-shell-active-page', 'true');
  for (const button of form.querySelectorAll('button')) {
    wheel(40, button);
    scroll(host, 200);
    assert.equal(gestures.active, false);
  }
  surface.page.append(form);
  wheel(40);
  scroll(host, 200);
  assert.equal(gestures.active, false);
});

test('侧栏切换后官网可分多次恢复历史位置，发送或手动滚动可重新锁定', async (t) => {
  const { doc, win, host, surface, mount } = makePage(t);
  const flush = controlFrames(win);
  const form = doc.createElement('form');
  form.setAttribute('data-composer-placement', 'thread');
  surface.page.append(form);
  startLock(t, win);
  const nativeScroll = (top: number, expectedFrames?: number) => {
    host.scrollTop = top;
    host.dispatchEvent(new win.Event('scroll'));
    const frames = flush();
    if (expectedFrames !== undefined) assert.equal(frames, expectedFrames);
    return host.scrollTop;
  };
  flush();
  assert.equal(nativeScroll(600), 600);
  assert.equal(nativeScroll(820), 820);
  form.dispatchEvent(new win.Event('submit', { bubbles: true }));
  assert.equal(nativeScroll(970), 820);
  // 编辑和普通发送都留在原会话地址。旧后文被替换后，允许官网直接定位到新的分支。
  const user = doc.createElement('div');
  user.setAttribute('data-chatgpt-search-unit-key', 'turn-a:user');
  const inline = doc.createElement('form');
  user.append(inline);
  host.firstElementChild!.append(user);
  inline.dispatchEvent(new win.Event('submit', { bubbles: true }));
  mount('edited-turn', 650);
  assert.equal(nativeScroll(405), 405);
  assert.equal(nativeScroll(610, 0), 610);
  host.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true, deltaY: 30 }));
  assert.equal(nativeScroll(640), 640);
  await new Promise<void>((done) => win.setTimeout(done, 220));
  flush();
  assert.equal(nativeScroll(700), 640);
  host.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true, deltaY: 1 }));
  // 先换地址，旧 DOM 和上一页的惯性还在；下一帧才挂新轮次。
  win.history.pushState(null, '', '/c/mushrooms');
  win.dispatchEvent(new win.Event('popstate'));
  assert.equal(nativeScroll(510), 510);
  mount('new-turn', 1100);
  assert.equal(nativeScroll(1050), 1050);
  assert.equal(nativeScroll(1200), 1200);
  form.dispatchEvent(new win.Event('submit', { bubbles: true }));
  assert.equal(nativeScroll(1310), 1200);
  // 同一对话的搜索命中不换路径。组合输入确认和在新标签打开都保留当前阅读位置。
  const dialog = doc.createElement('div');
  dialog.setAttribute('role', 'dialog');
  dialog.innerHTML =
    '<input role="combobox" aria-controls="results" aria-activedescendant="hit"><div id="results" role="listbox"><a id="hit" role="option" href="/c/mushrooms?src=search">结果</a></div>';
  doc.body.append(dialog);
  const input = dialog.querySelector('input')!;
  for (const extra of [{ isComposing: true }, { metaKey: true }]) {
    input.dispatchEvent(
      new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...extra }),
    );
    assert.equal(nativeScroll(1250), 1200);
  }
  input.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(nativeScroll(210), 210);
  form.dispatchEvent(new win.Event('submit', { bubbles: true }));
  assert.equal(nativeScroll(300), 210);
  const sidebar = doc.createElement('aside');
  sidebar.setAttribute('data-sidebar-navigation-root', 'true');
  sidebar.innerHTML = '<a href="/c/mushrooms">当前对话</a>';
  doc.body.append(sidebar);
  const link = sidebar.querySelector('a')!;
  link.addEventListener('click', (event) => event.preventDefault());
  link.click();
  assert.equal(nativeScroll(850), 850);
});

test('草稿换行让输入框变高时由官网挪动正文，停稳后从新位置接着锁', async (t) => {
  const { doc, win, host, surface } = makePage(t);
  const flush = controlFrames(win);
  const form = doc.createElement('form');
  form.setAttribute('data-composer-placement', 'thread');
  surface.page.append(form);
  const watching: { target: Element; report: ResizeObserverCallback; self: ResizeObserver }[] = [];
  win.ResizeObserver = class implements ResizeObserver {
    private readonly report: ResizeObserverCallback;
    constructor(report: ResizeObserverCallback) {
      this.report = report;
    }
    observe(target: Element) {
      watching.push({ target, report: this.report, self: this });
    }
    unobserve() {}
    disconnect() {}
  };
  const resize = (height: number) => {
    for (const { target, report, self } of watching)
      if (target === form)
        report([{ target, contentRect: { height } } as unknown as ResizeObserverEntry], self);
  };
  const nativeScroll = (top: number) => {
    host.scrollTop = top;
    host.dispatchEvent(new win.Event('scroll'));
    flush();
    return host.scrollTop;
  };
  startLock(t, win);
  flush();
  form.dispatchEvent(new win.Event('submit', { bubbles: true }));
  flush();
  resize(52);
  assert.equal(nativeScroll(260), 190, '第一次报告只是当前高度，锁照常生效');
  resize(125);
  assert.equal(nativeScroll(263), 263, '输入框长高时跟着官网走，不把正文拉回去');
  await new Promise<void>((done) => win.setTimeout(done, 450));
  flush();
  assert.equal(nativeScroll(400), 263, '停稳后锁住新的位置');
});

test('锁开着时亲手发送，草稿清空和官网把新问题顶上来都不会挪动正文', (t) => {
  const { doc, win, host, surface } = makePage(t);
  let now = 1000;
  t.mock.method(win.performance, 'now', () => now);
  const form = doc.createElement('form');
  form.setAttribute('data-composer-placement', 'thread');
  form.innerHTML = '<button type="button">Send</button>';
  surface.page.append(form);
  const reports: ((height: number) => void)[] = [];
  win.ResizeObserver = class implements ResizeObserver {
    private readonly report: ResizeObserverCallback;
    constructor(report: ResizeObserverCallback) {
      this.report = report;
    }
    observe(target: Element) {
      if (target === form)
        reports.push((height) =>
          this.report(
            [{ target, contentRect: { height } } as unknown as ResizeObserverEntry],
            this,
          ),
        );
    }
    unobserve() {}
    disconnect() {}
  };
  const resize = (height: number) => reports.forEach((report) => report(height));
  const flush = controlFrames(win);
  startLock(t, win);
  flush();
  host.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true, deltaY: 1 }));
  now += 2000;
  win.dispatchEvent(new win.Event('resize'));
  flush();
  resize(52);
  resize(125);
  now += 100;
  form.querySelector('button')!.click();
  flush();
  now += 100;
  resize(52);
  flush();
  for (const top of [200, 260, 420, 800]) {
    now += 120;
    host.scrollTop = top;
    host.dispatchEvent(new win.Event('scroll'));
    flush();
    assert.equal(host.scrollTop, 190);
  }
});

test('官网直接跳到底部时，画面画出来之前就扶正；读者在滚动或关锁后不干预', async (t) => {
  const { win, host } = makePage(t);
  const flush = controlFrames(win);
  const { scrollTo } = host;
  const { ctx, end } = lockContext(win, new Map());
  const stop = startHolding(ctx, true);
  flush();
  host.scrollTo({ top: 1500, behavior: 'instant' });
  assert.equal(host.scrollTop, 1500, '官网自己的调用照常执行');
  await Promise.resolve();
  assert.equal(host.scrollTop, 190, '没有等到下一帧');
  host.dispatchEvent(new win.WheelEvent('wheel', { bubbles: true, deltaY: 30 }));
  host.scrollTo({ top: 600 });
  await Promise.resolve();
  flush();
  assert.equal(host.scrollTop, 600);
  stop();
  end();
  assert.equal(host.scrollTo, scrollTo);
});

test('首页首条在新会话中稍后才获得轮次标识，仍可在滚动时接续锁定', async (t) => {
  const { win, host, turn } = makePage(t);
  win.history.replaceState(null, '', '/');
  win.fetch = async () => new win.Response(null, { status: 204 });
  const flush = controlFrames(win);
  startLock(t, win);
  flush();
  await win.fetch('https://chatgpt.com/backend-api/conversation', {
    method: 'POST',
    body: JSON.stringify({ action: 'next', messages: [{ id: 'first', author: { role: 'user' } }] }),
  });
  win.history.pushState(null, '', '/c/example');
  win.dispatchEvent(new win.Event('resize'));
  flush();

  // 官网可以只更新已挂载列表的组件属性。此时只有随后的滚动能认出首页刚发的消息。
  const row = {
    turn: { status: 'in_progress', items: [{ type: 'user-message', messageId: 'first' }] },
    turnKey: 'turn-a',
    isMostRecentTurn: true,
    conversationId: 'example',
  };
  Object.assign(turn, {
    __reactFiber$test: { memoizedProps: { rows: [row], onTurnLayoutReady() {} } },
  });
  host.scrollTop = 220;
  host.dispatchEvent(new win.Event('scroll'));
  assert.equal(flush(), 1);
  host.scrollTop = 390;
  host.dispatchEvent(new win.Event('scroll'));
  flush();
  assert.equal(host.scrollTop, 220);
});

test('刷新正在生成的对话，读者什么都不做，位置恢复完也会自动锁住', (t) => {
  const { win, host, turn } = makePage(t);
  let height = 1800;
  Object.defineProperty(host, 'scrollHeight', { configurable: true, get: () => height });
  const row = {
    turn: { status: 'in_progress', items: [{ type: 'user-message', messageId: 'first' }] },
    turnKey: 'turn-a',
    isMostRecentTurn: true,
    conversationId: 'example',
  };
  Object.assign(turn, {
    __reactFiber$test: { memoizedProps: { rows: [row], onTurnLayoutReady() {} } },
  });
  let now = 1000;
  t.mock.method(win.performance, 'now', () => now);
  const flush = controlFrames(win);
  startLock(t, win);
  flush();
  /** 回复长出一行，官网跟着滚到底。 */
  const grow = () => {
    height += 26;
    host.scrollTop += 26;
    now += 120;
    const native = host.scrollTop;
    win.dispatchEvent(new win.Event('resize'));
    flush();
    return host.scrollTop === native;
  };
  assert.ok(grow() && grow() && grow(), '刚打开时由官网恢复位置');
  let followed = 0;
  while (grow()) assert.ok(++followed < 12);
  const held = host.scrollTop;
  assert.ok(!grow() && !grow());
  assert.equal(host.scrollTop, held);
});

test('官网保留已隐藏的旧滚动区时只使用当前可见的时间线', (t) => {
  const { doc, host, surface } = makePage(t);
  const next = doc.createElement('div');
  next.setAttribute('data-app-action-timeline-scroll', '');
  Object.defineProperty(next, 'clientHeight', { value: 350 });
  const inactive = doc.createElement('div');
  doc.body.append(inactive);
  inactive.append(host);
  const hidden = doc.createElement('div');
  hidden.setAttribute('data-app-action-timeline-scroll', '');
  surface.page.append(hidden, next);
  assert.equal(findReadingSurface(doc, surface)?.host, next);
});

function lockContext(win: Window & typeof globalThis, saved: Map<string, unknown>) {
  const lifetime = new win.AbortController();
  const cleanups: (() => void)[] = [];
  const ctx: FeatureContext = {
    doc: win.document,
    win,
    signal: lifetime.signal,
    onCleanup: (cleanup) => {
      cleanups.push(cleanup);
    },
    settings: {
      get: <T>(key: string, fallback: T) => (saved.has(key) ? (saved.get(key) as T) : fallback),
      set: (key, value) => {
        saved.set(key, value);
      },
      watch: () => () => {},
    },
    notify: () => {},
    report: () => {},
    diagnose: () => {},
  };
  const end = () => {
    lifetime.abort();
    cleanups.reverse().forEach((cleanup) => cleanup());
  };
  return { ctx, end };
}

/** 官网页头：标题在左，分享等按钮在最右一排。 */
function addTitlebar(page: Element) {
  const bar = page.ownerDocument.createElement('div');
  bar.setAttribute('data-app-shell-main-titlebar', 'true');
  bar.innerHTML = '<div>标题</div><div class="actions"><button>Share</button></div>';
  page.prepend(bar);
  return bar.querySelector('.actions')!;
}
const lockButton = (doc: Document) =>
  doc.querySelector('[data-toolbox-ui="reading-lock"]')?.shadowRoot?.querySelector('button');

test('保存过的关闭状态会沿用，锁排在官网按钮左边，点击开启与关闭会即时改变滚动行为', (t) => {
  const { doc, win, surface, host } = makePage(t);
  const form = doc.createElement('form');
  form.setAttribute('data-composer-placement', 'thread');
  surface.page.append(form);
  const actions = addTitlebar(surface.page);
  const flush = controlFrames(win);
  const { ctx, end } = lockContext(win, new Map([['reading.position-locked', false]]));
  readingLock.start(ctx);
  const button = lockButton(doc);
  assert.ok(button);
  assert.equal(actions.firstElementChild?.getAttribute('data-toolbox-ui'), 'reading-lock');
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  button.click();
  flush();
  host.scrollTop = 400;
  host.dispatchEvent(new win.Event('scroll'));
  flush();
  assert.equal(host.scrollTop, 190);
  button.click();
  host.scrollTop = 310;
  host.dispatchEvent(new win.Event('scroll'));
  flush();
  assert.equal(host.scrollTop, 310);
  end();
  assert.equal(lockButton(doc), undefined);
});

test('Dot 和普通对话的锁各自独立：默认都开启，改一边不影响另一边', (t) => {
  const { doc, win, surface } = makePage(t);
  const list = doc.createElement('div');
  list.setAttribute('data-role', 'messages-scroll');
  surface.page.append(list);
  addTitlebar(surface.page);
  controlFrames(win);
  const saved = new Map<string, unknown>([['reading.position-locked', true]]);
  const visit = (path: string) => {
    win.history.pushState({}, '', path);
    win.dispatchEvent(new win.Event('popstate'));
  };
  const { ctx, end } = lockContext(win, saved);
  readingLock.start(ctx);
  const pressed = () => lockButton(doc)!.getAttribute('aria-pressed');
  assert.equal(pressed(), 'true');
  lockButton(doc)!.click();
  assert.equal(pressed(), 'false');
  visit('/dots/example');
  assert.equal(pressed(), 'true');
  visit('/c/example');
  assert.equal(pressed(), 'false');
  lockButton(doc)!.click();
  visit('/dots/example');
  lockButton(doc)!.click();
  assert.equal(pressed(), 'false');
  visit('/c/example');
  assert.equal(pressed(), 'true');
  assert.deepEqual(Object.fromEntries(saved), {
    'reading.position-locked': true,
    'reading.position-locked.dots': false,
  });
  end();
});
