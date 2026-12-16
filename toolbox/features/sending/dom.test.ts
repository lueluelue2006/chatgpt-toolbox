import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { readSelectedModel } from '../../site/models.ts';
import { actionOfButton, readSendState } from '../../site/sending.ts';
import { plainDraft } from '../../site/sending/draft.ts';
import { nativeSubmissionMode } from '../../site/sending/native-mode.ts';
import { SendingController } from './controller.ts';
import { SendPermit } from './permit.ts';
import { sessionsFor, Sessions } from './sessions.ts';
import type { TurnObservation } from '../../site/turn-requests.ts';

/** 纯输入/事件行为只需一个带已知语义的输入框。官网是否仍提供这些语义由实站验收。 */
function fixture() {
  const window = new TestWindow({ url: 'https://chatgpt.com/c/test-only' });
  const win = window as unknown as Window & typeof globalThis;
  const doc = win.document;
  const controller = new win.AbortController();
  const callbacks: (() => void)[] = [];
  const ctx: FeatureContext = {
    win,
    doc,
    signal: controller.signal,
    onCleanup(fn) {
      callbacks.push(fn);
    },
    settings: {
      get: <T>(key: string, value: T) => (key === 'sending.confirmPro' ? (false as T) : value),
      set() {},
      watch() {
        return () => undefined;
      },
    },
    notify() {},
    report(_, reason) {
      throw new Error(reason);
    },
    diagnose() {},
  };
  doc.body.innerHTML =
    '<div data-app-shell-active-page="false"><form data-composer-placement="home"><button aria-label="Stop">Stop</button></form></div>' +
    '<main data-app-shell-active-page="true"><article data-turn-key="first"><div data-talvt-turn-state="complete"></div></article>' +
    '<form data-composer-placement="thread"><div data-composer-markdown contenteditable="true"><p>一条草稿</p></div>' +
    '<button type="button" data-composer-navigation-target="reasoning">模型</button><button type="button" aria-label="Add attachments">+</button>' +
    '<button type="submit" aria-label="Send">Send</button></form></main>';
  const field = doc.querySelector<HTMLElement>('[contenteditable]')!;
  const button = doc.querySelector<HTMLButtonElement>('main [type="submit"]')!;
  const state = doc.querySelector<HTMLElement>('[data-talvt-turn-state]')!;
  // happy-dom 没有编辑命令，这里把浏览器原生 delete 的可观察结果交回同一份 DOM。
  doc.execCommand = (op, _, value) => {
    if (op !== 'delete' && op !== 'insertText') return false;
    const paragraph = doc.createElement('p');
    paragraph.textContent = op === 'insertText' ? (value ?? '') : '';
    field.replaceChildren(paragraph);
    return true;
  };
  const key = (options: KeyboardEventInit = {}) => {
    const event = new win.KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      metaKey: true,
      bubbles: true,
      cancelable: true,
      ...options,
    });
    field.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const close = async () => {
    controller.abort();
    callbacks.reverse().forEach((fn) => fn());
    await window.happyDOM.abort();
    await window.happyDOM.close();
  };
  return { win, doc, ctx, field, button, state, key, close };
}

test('当前末轮完成后 ⌘Enter 交给官网，隐藏首页上的旧 Stop 和“添加附件”按钮均不拦截', async () => {
  const page = fixture();
  try {
    new SendingController(page.ctx);
    assert.equal(readSendState(page.doc).busy, false);
    assert.equal(plainDraft(page.doc), '一条草稿');
    assert.equal(page.key(), false);
    assert.equal(plainDraft(page.doc), '一条草稿');
  } finally {
    await page.close();
  }
});

test('活动回复仍在作图时连续两次 ⌘Enter 能分别清空草稿并加入同一队列', async () => {
  const page = fixture();
  try {
    new SendingController(page.ctx);
    page.state.setAttribute('data-talvt-turn-state', 'running');
    page.button.type = 'button';
    page.button.setAttribute('aria-label', 'Stop');
    assert.equal(page.key(), true);
    assert.equal(plainDraft(page.doc), '');
    page.field.firstElementChild!.textContent = '第二条草稿';
    assert.equal(page.key(), true);
    assert.equal(plainDraft(page.doc), '');
    await new Promise((resolve) => setTimeout(resolve, 70));
    const panel = page.doc.querySelector('[data-cgt-queue]')?.shadowRoot;
    // 平时只有一行，列表不展开，也就不会盖住正文。
    assert.equal(panel?.querySelector('section')?.hidden, true);
    assert.match(panel!.querySelector('.toggle')!.textContent, /待发 2/u);
    assert.deepEqual(
      sessionsFor(page.doc)
        .current()
        .queue.items.map((item) => item.text),
      ['一条草稿', '第二条草稿'],
    );
    assert.equal(page.doc.querySelector('dialog[data-cgt-pro-confirm]'), null);
  } finally {
    await page.close();
  }
});

test('纯文本队列保留用户换行，不接管已附文件及富文本草稿', async () => {
  const page = fixture();
  try {
    page.field.innerHTML = '<p>a</p><p></p><p>b<br>c</p>';
    assert.equal(plainDraft(page.doc), 'a\n\nb\nc');
    page.field.innerHTML = '<p><span data-prompt-literal-paste>蓝图已收</span></p>';
    assert.equal(plainDraft(page.doc), '蓝图已收');
    page.field.innerHTML = '<p><span data-prompt-literal-paste><a href="/">链接</a></span></p>';
    assert.equal(plainDraft(page.doc), null);
    page.field.innerHTML = '<p>可见<strong>格式</strong></p>';
    assert.equal(plainDraft(page.doc), null);
    page.field.innerHTML = '<p>有图片</p>';
    page.button.setAttribute('aria-label', 'Remove image');
    assert.equal(plainDraft(page.doc), null);
  } finally {
    await page.close();
  }
});

test('同一个 Pro 许可只能放行当前模型与路径的一次实际派发，拒绝或 prepare 不消耗', () => {
  const permit = new SendPermit();
  permit.issue('send', '/c/x', 'pro', 1000);
  assert.equal(permit.allows('send', '/c/y', 'pro', 1100), false);
  assert.equal(permit.allows('steer', '/c/x', 'pro', 1100), false);
  assert.equal(permit.allows('send', '/c/x', 'other', 1100), false);
  assert.equal(permit.allows('send', '/c/x', 'pro', 1100), true);
  assert.equal(permit.allows('send', '/c/x', 'pro', 1200), true);
  permit.dispatched('send');
  assert.equal(permit.allows('send', '/c/x', 'pro', 1300), false);
  permit.issue('stop', '/c/x', 'pro', 2000);
  assert.equal(permit.allows('stop', '/c/x', 'pro', 20000), false);
});

function nativeForm(t: TestContext, page: ReturnType<typeof fixture>) {
  const form = page.button.form!;
  const props = {
    isSteeringEnabled: false,
    isStreaming: false,
    isSubmitting: false,
    isStopping: false,
    canQueueNativeAnswerSubmission: false,
    onSubmit() {},
  };
  const key = '__reactFiber$test';
  Object.assign(form, { [key]: { memoizedProps: props } });
  // happy-dom 的表单代理在 Object.keys 里只列控件序号。仅补上本表单模拟的 React 自有属性。
  const keys = Object.keys;
  t.mock.method(Object, 'keys', (value: object) =>
    value === form ? [...keys(value), key] : keys(value),
  );
  return props;
}

const settlePanel = () => new Promise((resolve) => setTimeout(resolve, 85));

test('⌘Enter 只排队，即使蓝箭头能插话也不点击。闲时和输入法保留原键，空草稿和附件不入队', async (t) => {
  const page = fixture();
  t.after(page.close);
  const props = nativeForm(t, page);
  new SendingController(page.ctx);
  const queue = sessionsFor(page.doc).current().queue;
  let clicks = 0;
  page.button.addEventListener('click', (event) => {
    event.preventDefault();
    clicks++;
  });
  assert.equal(page.key(), false);
  props.isSteeringEnabled = props.isStreaming = true;
  page.state.dataset.talvtTurnState = 'running';
  assert.equal(actionOfButton(page.doc, page.button), 'steer');
  assert.equal(page.key({ isComposing: true }), false);
  assert.equal(page.key({ repeat: true }), true);
  assert.equal(queue.items.length, 0);
  assert.equal(page.key(), true);
  assert.equal(plainDraft(page.doc), '');
  assert.equal(page.key(), true);
  page.field.innerHTML = '<p>下一条</p><p>第二行</p>';
  page.button.setAttribute('aria-label', 'Remove image');
  assert.equal(page.key(), true);
  assert.equal(queue.items.length, 1);
  page.button.setAttribute('aria-label', 'Send');
  queue.paused = '已暂停';
  assert.equal(page.key(), true);
  assert.deepEqual(
    queue.items.map((item) => item.text),
    ['一条草稿', '下一条\n第二行'],
  );
  assert.equal(queue.paused, '已暂停');
  assert.equal(clicks, 0);
});

test('排了很多条时，收起也看得出不止一条。列表开着时点输入框继续加，不会自己收起', async (t) => {
  const page = fixture();
  t.after(page.close);
  new SendingController(page.ctx);
  page.state.dataset.talvtTurnState = 'running';
  const add = (text: string) => {
    page.field.innerHTML = '<p>' + text + '</p>';
    assert.equal(page.key(), true);
  };
  add('第一条');
  await settlePanel();
  const panel = page.doc.querySelector('[data-cgt-queue]')!.shadowRoot!;
  const toggle = () => panel.querySelector<HTMLButtonElement>('.toggle')!;
  assert.doesNotMatch(toggle().textContent, /下一条/u);
  for (let n = 2; n <= 12; n++) add('第' + n + '条');
  await settlePanel();
  assert.match(toggle().textContent, /待发 12下一条：第一条/u);
  toggle().click();
  await settlePanel();
  page.field.dispatchEvent(new page.win.Event('pointerdown', { bubbles: true, composed: true }));
  add('列表开着时加的');
  await settlePanel();
  assert.equal(toggle().getAttribute('aria-expanded'), 'true');
  assert.equal(panel.querySelectorAll('li').length, 13);
  page.state.dispatchEvent(new page.win.Event('pointerdown', { bubbles: true, composed: true }));
  await settlePanel();
  assert.equal(toggle().getAttribute('aria-expanded'), 'false');
});

test('Tab 归官网，用来接受建议问题。空闲和回复中都不拦截，也不排队', async (t) => {
  const page = fixture();
  t.after(page.close);
  new SendingController(page.ctx);
  const tab = { key: 'Tab', code: 'Tab', metaKey: false };
  assert.equal(page.key(tab), false);
  page.state.dataset.talvtTurnState = 'running';
  assert.equal(page.key(tab), false);
  assert.equal(sessionsFor(page.doc).current().queue.items.length, 0);
  assert.equal(plainDraft(page.doc), '一条草稿');
});

test('临时会话 ID 可接回同一页最终回复，编辑期间不发旧文，保存后只提交一次', async (t) => {
  const page = fixture();
  t.after(page.close);
  const props = nativeForm(t, page);
  const row = {
    conversationId: 'local-chatgpt:alias',
    turnKey: 'first',
    isMostRecentTurn: true,
    hasStreamingFinalText: false,
    showPendingLoadingMessage: false,
    turn: {
      status: 'in_progress',
      items: [
        { type: 'user-message', messageId: '00000000-0000-4000-8000-000000000003' },
        { type: 'assistant-message', phase: 'final_answer', completed: false },
      ],
    },
  };
  const owner = {
    conversationId: row.conversationId,
    composerConversationId: row.conversationId,
    scrollStateConversationId: 'test-only',
  };
  Object.assign(page.state.parentElement!, {
    __reactFiber$test: {
      memoizedProps: { rows: [row], onTurnLayoutReady() {} },
      return: { memoizedProps: owner },
    },
  });
  props.isStreaming = true;
  page.state.dataset.talvtTurnState = 'running';
  const sent: (string | null)[] = [];
  page.button.addEventListener('click', (event) => {
    event.preventDefault();
    sent.push(plainDraft(page.doc));
  });
  new SendingController(page.ctx);
  assert.equal(page.key(), true);
  await settlePanel();
  const host = page.doc.querySelector('[data-cgt-queue]')!;
  assert.equal(page.button.form!.nextSibling, host);
  const panel = host.shadowRoot!;
  const toggle = panel.querySelector<HTMLButtonElement>('[aria-label="展开队列"]')!;
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  toggle.click();
  await settlePanel();
  panel.querySelector<HTMLButtonElement>('[aria-label="编辑"]')!.click();
  const input = panel.querySelector('textarea')!;
  input.value = '编辑后的内容';
  input.dispatchEvent(new page.win.Event('input'));
  props.isStreaming = false;
  page.state.dataset.talvtTurnState = row.turn.status = 'complete';
  row.turn.items[1].completed = true;
  assert.equal(readSendState(page.doc).nativeReply, 'complete');
  await settlePanel();
  assert.deepEqual(sent, []);
  assert.equal(panel.querySelector('textarea'), input);
  input.dispatchEvent(new page.win.KeyboardEvent('keydown', { key: 'Enter', metaKey: true }));
  await settlePanel();
  assert.deepEqual(sent, ['编辑后的内容']);
  assert.equal(sessionsFor(page.doc).current().queue.items.length, 1);
});

test('入队后切换了会话，旧面板的发送按钮不能操作新页面的队首', async (t) => {
  const page = fixture();
  t.after(page.close);
  new SendingController(page.ctx);
  page.state.dataset.talvtTurnState = 'running';
  assert.ok(page.key());
  page.state.dataset.talvtTurnState = 'complete';
  await settlePanel();
  const panel = page.doc.querySelector('[data-cgt-queue]')!.shadowRoot!;
  const send = [...panel.querySelectorAll('button')].find((b) => b.textContent === '发送队首')!;
  page.win.history.pushState({}, '', '/c/other');
  const queue = sessionsFor(page.doc).current().queue;
  queue.add('另一页的消息', 'first');
  queue.paused = '已暂停';
  send.click();
  assert.equal(queue.attempt, null);
  assert.equal(queue.paused, '已暂停');
  assert.equal(plainDraft(page.doc), '');
});

function siteClick(page: ReturnType<typeof fixture>, button = page.button) {
  const gesture = new page.win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  Object.defineProperty(gesture, 'isTrusted', { value: true });
  button.dispatchEvent(gesture);
}

function recordingFixture(t: TestContext, model: string) {
  const page = fixture();
  const form = page.button.form!;
  const props = nativeForm(t, page);
  Object.assign(props, {
    selectedModel: { slug: model },
    models: {
      versionOptions: [{ id: '6', options: [{ slug: model, isAvailable: true, title: model }] }],
    },
    onModelChange() {},
  });
  form.querySelector('[data-composer-navigation-target="reasoning"]')!.remove();
  page.button.remove();
  const bar = page.doc.createElement('div');
  bar.setAttribute('data-dictation-recording-controls', '');
  const buttons = ['Send', 'Cancel dictation', 'Stop dictation'].map((name) => {
    const button = page.doc.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', name);
    bar.append(button);
    return button;
  });
  form.append(bar);
  page.ctx.settings.get = <T>(_key: string, value: T) => value;
  let count = 0;
  page.win.fetch = async () => {
    count++;
    return new Response('ok');
  };
  new SendingController(page.ctx);
  const queue = sessionsFor(page.doc).current().queue;
  queue.add('一条草稿', 'first');
  queue.begin('send', 'first');
  queue.attempt!.clicked = true;
  const request = () =>
    page.win.fetch('/backend-api/f/conversation', {
      method: 'POST',
      body: JSON.stringify({
        model,
        conversation_id: 'test-only',
        action: 'next',
        messages: [{ id: 'dictated', author: { role: 'user' } }],
      }),
    });
  const choose = (text: string) => {
    const button = [...page.doc.querySelectorAll<HTMLButtonElement>('dialog button')].find(
      (b) => b.textContent === text,
    );
    assert.ok(button, text);
    button.click();
  };
  return {
    page,
    form,
    bar,
    send: buttons[0]!,
    cancel: buttons[1]!,
    stop: buttons[2]!,
    queue,
    request,
    choose,
    count: () => count,
  };
}

test('录音条的 Pro Send 确认两次后只发送一次，取消或停止录音均不发，文字队首不认领录音', async (t) => {
  const r = recordingFixture(t, 'gpt-6-pro');
  try {
    assert.equal(readSelectedModel(r.page.doc)?.pro, true);
    let activations = 0,
      pending: Promise<Response> | undefined;
    r.send.addEventListener('click', () => {
      activations++;
      pending = r.request();
    });
    siteClick(r.page, r.cancel);
    siteClick(r.page, r.stop);
    assert.equal(r.page.doc.querySelector('dialog'), null);
    siteClick(r.page, r.send);
    assert.equal(r.page.doc.querySelector('dialog .switch-model'), null);
    r.choose('取消');
    await Promise.resolve();
    assert.equal(activations, 0);
    assert.equal(r.queue.attempt!.detached, false);
    siteClick(r.page, r.send);
    r.choose('继续发送');
    siteClick(r.page, r.cancel);
    r.choose('确认发送');
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(activations, 0);
    assert.equal(r.queue.attempt!.detached, false);
    siteClick(r.page, r.send);
    r.choose('继续发送');
    assert.equal(r.count(), 0);
    r.page.field.firstElementChild!.textContent = '合成转录继续更新';
    r.choose('确认发送');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await pending;
    assert.equal(activations, 1);
    assert.equal(r.count(), 1);
    assert.equal(r.queue.attempt!.detached, true);
    assert.equal(r.queue.attempt!.requestId, null);
    await assert.rejects(r.request(), /尚未确认/);
    assert.equal(r.count(), 1);
  } finally {
    await r.page.close();
  }
});

test('Pro 确认期间换录音条，旧录音和新录音都不会收到确认点击', async (t) => {
  const r = recordingFixture(t, 'gpt-6-pro');
  try {
    let clicks = 0;
    r.send.addEventListener('click', () => {
      clicks++;
    });
    siteClick(r.page, r.send);
    r.choose('继续发送');
    const next = r.bar.cloneNode(true) as HTMLElement;
    next.querySelector('button')!.addEventListener('click', () => {
      clicks++;
    });
    r.bar.replaceWith(next);
    r.choose('确认发送');
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(clicks, 0);
    assert.equal(r.count(), 0);
    assert.equal(r.queue.attempt!.detached, false);
  } finally {
    await r.page.close();
  }
});

for (const operation of ['原表单异步提交', '更换表单', '主动停止录音']) {
  test('Pro 录音确认为当前录音保留一次许可，' + operation, async (t) => {
    const r = recordingFixture(t, 'gpt-6-pro');
    try {
      let nativeClicks = 0;
      r.send.addEventListener('click', () => {
        nativeClicks++;
      });
      siteClick(r.page, r.send);
      r.choose('继续发送');
      r.choose('确认发送');
      await new Promise((resolve) => setTimeout(resolve, 0));
      assert.equal(nativeClicks, 1);
      if (operation === '主动停止录音') siteClick(r.page, r.stop);
      r.bar.remove();
      const replace = operation === '更换表单';
      const form = replace ? (r.form.cloneNode(false) as HTMLFormElement) : r.form;
      if (replace) r.form.replaceWith(form);
      const picker = r.page.doc.createElement('button');
      picker.dataset.composerNavigationTarget = 'reasoning';
      Object.assign(picker, {
        __reactFiber$test: {
          memoizedProps: {
            selectedModel: { slug: 'gpt-6-pro' },
            models: { versionOptions: [] },
            onModelChange() {},
          },
        },
      });
      form.append(picker);
      assert.equal(readSelectedModel(r.page.doc)?.pro, true);
      if (operation !== '原表单异步提交') await assert.rejects(r.request(), /尚未确认/u);
      else await r.request();
      await assert.rejects(r.request(), /尚未确认/u);
      assert.equal(r.count(), operation === '原表单异步提交' ? 1 : 0);
    } finally {
      await r.page.close();
    }
  });
}

test('普通模型的录音 Send 直接交给官网一次，普通回车与纯文本队列不会点击录音按钮', async (t) => {
  const r = recordingFixture(t, 'gpt-6-2-thinking');
  try {
    assert.equal(readSelectedModel(r.page.doc)?.pro, false);
    let clicks = 0,
      pending: Promise<Response> | undefined;
    r.send.addEventListener('click', () => {
      clicks++;
      pending = r.request();
    });
    r.page.key();
    assert.equal(clicks, 0);
    siteClick(r.page, r.send);
    await pending;
    assert.equal(r.page.doc.querySelector('dialog'), null);
    assert.equal(clicks, 1);
    assert.equal(r.count(), 1);
    assert.equal(r.queue.attempt!.requestId, null);
    assert.deepEqual(
      r.queue.items.map((item) => item.text),
      ['一条草稿'],
    );
  } finally {
    await r.page.close();
  }
});

for (const [input, kind] of [
  ['蓝箭头', 'send'],
  ['⌘Enter', 'send'],
  ['⌘⇧Enter', 'steer'],
] as const) {
  test(input + '可以接手未派发的队首，一次手势只交给官网一个新用户请求 ' + kind, async (t) => {
    const page = fixture();
    const props = nativeForm(t, page);
    const requests: string[] = [];
    page.win.fetch = async (_url, init) => {
      requests.push(JSON.parse(String(init?.body)).messages[0].author.role);
      return new Response('ok');
    };
    const post = (role: string, id: string, steer = false) =>
      page.win.fetch(steer ? '/backend-api/steer_turn' : '/backend-api/f/conversation', {
        method: 'POST',
        body: JSON.stringify({
          action: 'next',
          conversation_id: 'test-only',
          messages: [{ id, author: { role } }],
        }),
      });
    const activate =
      input === '蓝箭头' ? () => siteClick(page) : () => page.key({ shiftKey: kind === 'steer' });
    try {
      new SendingController(page.ctx);
      const queue = sessionsFor(page.doc).current().queue;
      page.state.setAttribute('data-talvt-turn-state', 'running');
      page.button.setAttribute('aria-label', 'Stop');
      assert.ok(page.key());
      assert.equal(plainDraft(page.doc), '');
      page.state.setAttribute('data-talvt-turn-state', 'complete');
      page.button.setAttribute('aria-label', 'Send');
      await new Promise((resolve) => setTimeout(resolve, 65));
      const panel = page.doc.querySelector('[data-cgt-queue]')!.shadowRoot!;
      let clicks = 0,
        submits = 0;
      page.button.addEventListener('click', (e) => {
        e.preventDefault();
        clicks++;
        // 第一轮自动点击被官网忽略，像现场一样，原文和蓝箭头仍在。
        if (clicks > 1)
          page.button.form!.dispatchEvent(
            new page.win.SubmitEvent('submit', { bubbles: true, cancelable: true }),
          );
      });
      page.button.form!.addEventListener('submit', (e) => {
        e.preventDefault();
        submits++;
      });
      [...panel.querySelectorAll('button')].find((b) => b.textContent === '发送队首')!.click();
      await new Promise((resolve) => setTimeout(resolve, 65));
      const attempt = queue.attempt!;
      assert.equal(attempt.clicked, true);
      assert.equal(clicks, 1);
      assert.equal(plainDraft(page.doc), '一条草稿');
      assert.match(panel.querySelector('[role=status]')!.textContent, /可用官网发送按钮/u);
      // 旧轮仍在运行；工具 POST 与页面准备状态均不算队首的用户 POST。
      page.state.setAttribute('data-talvt-turn-state', 'running');
      await post('tool', 'tool-output');
      assert.equal(attempt.requestId, null);
      props.isSubmitting = true;
      assert.equal(nativeSubmissionMode(page.doc)?.submitBlocked, true);
      activate();
      assert.equal(clicks, 1);
      props.isSubmitting = false;
      props.isSteeringEnabled = props.isStreaming = kind === 'steer';
      // 生成中普通发送键不能接手已回填的队首，也不能把原文再加入一份。
      assert.equal(page.key(), true);
      assert.equal(clicks, 1);
      assert.equal(queue.items.length, 1);
      assert.equal(plainDraft(page.doc), '一条草稿');
      if (kind === 'send') page.state.dataset.talvtTurnState = 'complete';
      activate();
      activate();
      assert.equal(clicks, 2);
      assert.equal(submits, 1);
      const id = '00000000-0000-4000-8000-000000000002';
      const sending = post('user', id, kind === 'steer');
      activate();
      // 即使此前被忽略的官网任务后来才调用 fetch，也不会让同一队首发送两次。
      await assert.rejects(post('user', 'delayed-second-id'), /队首的请求已经发出/u);
      await sending;
      assert.equal(clicks, 2);
      assert.deepEqual(requests, ['tool', 'user']);
      if (input === '蓝箭头') {
        // 官网重建草稿可跳过 beforeinput。即使原队首的回执仍未出队，另一份草稿也可以提交。
        page.field.firstElementChild!.textContent = '另一次独立提交';
        await post('user', 'different-draft');
        assert.deepEqual(requests, ['tool', 'user', 'user']);
      }
      const row = page.state.parentElement!;
      row.dataset.turnKey = 'second';
      const unit = page.doc.createElement('div');
      unit.setAttribute('data-chatgpt-search-unit-key', 'second:0:user');
      unit.setAttribute('data-chatgpt-search-message-ids', id);
      row.append(unit);
      await new Promise((resolve) => setTimeout(resolve, 65));
      assert.equal(queue.items.length, 0);
      if (input !== '蓝箭头') {
        await assert.rejects(post('user', 'late-after-receipt'), /队首的请求已经发出/u);
        page.field.firstElementChild!.textContent = '另一条手动输入';
        await post('user', 'independent');
        assert.deepEqual(requests, ['tool', 'user', 'user']);
      }
    } finally {
      await page.close();
    }
  });
}

for (const kind of ['send', 'steer']) {
  test('官网显示 ' + kind + ' 蓝箭头时，生成中 ⌘Enter 只排队，重复按键及附件不误发', async (t) => {
    const page = fixture();
    t.after(page.close);
    const props = nativeForm(t, page);
    props.isStreaming = props.isSteeringEnabled = kind === 'steer';
    const actions: string[] = [];
    page.button.addEventListener('click', (e) => {
      e.preventDefault();
      actions.push(String(actionOfButton(page.doc, page.button)));
    });
    page.state.dataset.talvtTurnState = 'in_progress';
    new SendingController(page.ctx);
    const queue = sessionsFor(page.doc).current().queue;
    assert.equal(actionOfButton(page.doc, page.button), kind);
    assert.equal(page.key(), true);
    assert.equal(plainDraft(page.doc), '');
    page.field.innerHTML = '<p>第二条</p>';
    assert.equal(page.key({ repeat: true }), true);
    assert.equal(plainDraft(page.doc), '第二条');
    queue.paused = '已暂停';
    assert.equal(page.key(), true);
    assert.equal(queue.paused, '已暂停');
    page.field.innerHTML = '<p>附图草稿</p>';
    const attachment = page.doc.createElement('button');
    attachment.setAttribute('aria-label', 'Remove image');
    page.button.form!.append(attachment);
    assert.equal(page.key(), true);
    assert.equal(page.field.textContent, '附图草稿');
    assert.deepEqual(
      queue.items.map((item) => item.text),
      ['一条草稿', '第二条'],
    );
    assert.deepEqual(actions, []);
    if (kind === 'steer') {
      attachment.remove();
      page.key({ shiftKey: true });
      assert.deepEqual(actions, ['steer']);
    }
  });
  test('蓝箭头首次提交服从工具间隙原生 ' + kind + '，有在先待发项时仍保持顺序', async (t) => {
    const page = fixture();
    const props = nativeForm(t, page);
    props.isStreaming = props.isSteeringEnabled = kind === 'steer';
    const actions: string[] = [];
    page.win.fetch = async () => new Response('ok');
    const activate = () => siteClick(page);
    try {
      new SendingController(page.ctx);
      const queue = sessionsFor(page.doc).current().queue;
      page.state.setAttribute('data-talvt-turn-state', 'in_progress');
      let sent: Promise<Response> | undefined;
      page.button.addEventListener('click', (e) => {
        e.preventDefault();
        const action = actionOfButton(page.doc, page.button);
        actions.push(String(action));
        sent = page.win.fetch(
          action === 'steer' ? '/backend-api/steer_turn' : '/backend-api/f/conversation',
          {
            method: 'POST',
            body: JSON.stringify({
              conversation_id: 'test-only',
              messages: [{ id: 'fresh', author: { role: 'user' } }],
            }),
          },
        );
      });
      assert.equal(readSendState(page.doc).busy, true);
      activate();
      await sent;
      assert.deepEqual(actions, [kind]);
      assert.equal(queue.items.length, 0);
      queue.add('更早的草稿', 'first');
      page.field.firstElementChild!.textContent = '后来的草稿';
      activate();
      assert.deepEqual(
        queue.items.map((item) => item.text),
        ['更早的草稿', '后来的草稿'],
      );
      assert.deepEqual(actions, [kind]);
    } finally {
      await page.close();
    }
  });
}

test('回填以后添加附件再从官网发送，只认作独立草稿，之前的纯文本队首留待核对', async () => {
  const page = fixture();
  page.win.fetch = async () => new Response('ok');
  try {
    new SendingController(page.ctx);
    const queue = sessionsFor(page.doc).current().queue;
    queue.add('一条草稿', 'first');
    queue.begin('send', 'first');
    const attempt = queue.attempt!;
    attempt.clicked = true;
    const remove = page.doc.createElement('button');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove image');
    page.button.form!.append(remove);
    assert.equal(plainDraft(page.doc), null);
    assert.equal(page.key(), false);
    let clicks = 0;
    page.button.addEventListener('click', (e) => {
      e.preventDefault();
      clicks++;
    });
    page.button.click();
    assert.equal(clicks, 1);
    await page.win.fetch('/backend-api/f/conversation', {
      method: 'POST',
      body: JSON.stringify({
        action: 'next',
        conversation_id: 'test-only',
        messages: [{ id: 'with-file', author: { role: 'user' } }],
      }),
    });
    assert.equal(attempt.requestId, null);
    assert.deepEqual(
      queue.items.map((item) => item.text),
      ['一条草稿'],
    );
    assert.match(queue.paused, /草稿已变化/u);
  } finally {
    await page.close();
  }
});

test('同一地址切换账户看不到前一账户队列，切回后原消息仍在且保持暂停', async () => {
  const page = fixture();
  try {
    const root = page.doc.documentElement;
    root.setAttribute('data-theme-user-id', 'test-user');
    root.setAttribute('data-theme-account-id', 'test-a');
    const sessions = new Sessions(page.doc);
    const first = sessions.current();
    first.queue.add('A的待发项', 'turn-a');
    root.setAttribute('data-theme-account-id', 'test-b');
    assert.deepEqual(sessions.current().queue.items, []);
    root.setAttribute('data-theme-account-id', 'test-a');
    assert.equal(sessions.current(), first);
    assert.equal(first.queue.items[0]!.text, 'A的待发项');
    assert.ok(first.queue.paused);
  } finally {
    await page.close();
  }
});

test('请求先于新对话地址、结束回执迟于切页，回到该对话仍能认领同一轮', async () => {
  const page = fixture();
  try {
    const sessions = new Sessions(page.doc);
    const origin = sessions.current();
    const send: TurnObservation = {
      kind: 'send',
      phase: 'dispatch',
      requestId: 'request',
      at: 1,
      dispatchedAt: 1,
      model: 'sample',
      mode: 'chat',
      effort: null,
      conversationId: 'destination',
      messageId: 'new-user',
      terminal: false,
      httpStatus: null,
    };
    const old = readSendState(page.doc);
    sessions.observe(send, old);
    assert.equal(origin.run.requestId, null);
    const next = { ...old, turnKey: 'new-turn', userId: 'new-user', busy: true, complete: false };
    page.win.history.pushState({}, '', '/c/destination');
    const active = sessions.current(next);
    active.run.sample(next);
    assert.equal(active.run.turn, 'new-turn');
    page.win.history.pushState({}, '', '/c/test-only');
    sessions.observe({ ...send, phase: 'stream-end', terminal: true, cleanStream: true }, old);
    assert.equal(sessions.current().run.ended, false);
    page.win.history.pushState({}, '', '/c/destination');
    assert.equal(sessions.current(next), active);
    assert.ok(active.run.canRelease('new-turn', { ...next, busy: false, complete: true }));
    // 在另一个标签发起的下一轮没有本页网络起点，不能借上一轮的传输回执。
    const later = { ...next, turnKey: 'another-turn', nativeReply: 'responding' as const };
    const resumed = sessions.current(later).run;
    assert.equal(resumed.requestId, null);
    assert.equal(resumed.anchorForQueue(later), 'another-turn');
    assert.equal(
      resumed.canRelease('another-turn', { ...later, busy: false, complete: true }),
      false,
    );
  } finally {
    await page.close();
  }
});

test('6 Pro 文字发送两步确认都只提供当前模型和取消，取消后不切换模型', async (t) => {
  const page = fixture();
  t.after(page.close);
  page.ctx.settings.get = <T>(_key: string, value: T) => value;
  const model = 'gpt-6-pro';
  const props = {
    selectedModel: { slug: model },
    models: {
      versionOptions: [{ id: '6', options: [{ slug: model, isAvailable: true, title: model }] }],
    },
    onModelChange() {
      assert.fail('确认框不应切换模型');
    },
  };
  Object.assign(page.doc.querySelector('[data-composer-navigation-target=reasoning]')!, {
    __reactFiber$test: { memoizedProps: props },
  });
  new SendingController(page.ctx);
  assert.equal(readSelectedModel(page.doc)?.pro, true);
  assert.ok(page.key());
  const buttons = () => [...page.doc.querySelectorAll<HTMLButtonElement>('dialog button')];
  assert.deepEqual(
    buttons().map((b) => b.textContent),
    ['取消', '继续发送'],
  );
  buttons()[1].click();
  assert.deepEqual(
    buttons().map((b) => b.textContent),
    ['确认发送', '取消'],
  );
  buttons()[1].click();
  await Promise.resolve();
  assert.equal(readSelectedModel(page.doc)?.model, model);
  assert.equal(plainDraft(page.doc), '一条草稿');
});

test('官网档位未知时，取消保留草稿，两次确认只允许一个原生请求', async () => {
  const page = fixture();
  page.ctx.settings.get = <T>(_key: string, value: T) => value;
  let networkCalls = 0;
  const url = 'https://chatgpt.com/backend-api/f/conversation';
  const init = {
    method: 'POST',
    body: JSON.stringify({
      model: 'sample-pro',
      conversation_id: 'test-only',
      messages: [{ author: { role: 'user' }, id: 'example-id' }],
    }),
  };
  page.win.fetch = async () => {
    networkCalls += 1;
    return new Response('ok');
  };
  try {
    new SendingController(page.ctx);
    let request: Promise<Response> | null = null;
    page.button.addEventListener('click', (event) => {
      event.preventDefault();
      request = page.win.fetch(url, init);
    });
    const choice = (text: string) => {
      const button = [...page.doc.querySelectorAll<HTMLButtonElement>('dialog button')].find(
        (item) => item.textContent === text,
      );
      assert.ok(button, text);
      button.click();
    };
    page.field.dispatchEvent(
      new page.win.KeyboardEvent('keydown', {
        code: 'Enter',
        key: 'Enter',
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    choice('取消');
    assert.equal(networkCalls, 0);
    await new Promise((resolve) => setTimeout(resolve, 0));
    page.button.click();
    choice('取消');
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(networkCalls, 0);
    assert.equal(plainDraft(page.doc), '一条草稿');
    page.button.click();
    const modal = page.doc.querySelector<HTMLDialogElement>('dialog')!;
    const first = modal.querySelector<HTMLButtonElement>('[data-confirm]')!;
    for (const key of ['Enter', ' ']) {
      const press = new page.win.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      first.dispatchEvent(press);
      assert.equal(press.defaultPrevented, true);
      assert.equal(modal.querySelector('[data-final]'), null);
    }
    choice('继续发送');
    assert.equal(networkCalls, 0);
    choice('确认发送');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await request;
    assert.equal(networkCalls, 1);
    await assert.rejects(page.win.fetch(url, init), /尚未确认/);
    assert.equal(networkCalls, 1);
  } finally {
    await page.close();
  }
});

test('纯图干净结束后原生按钮按顺序恰好点两次，第二轮思考未结束时队首继续等待', async () => {
  const page = fixture();
  const streams: ReadableStreamDefaultController<Uint8Array>[] = [];
  const sent: string[] = [];
  const efforts: string[] = [];
  const props = {
    selectedModel: { slug: 'gpt-6-2-thinking', thinkingEffort: 'max' },
    models: { versionOptions: [] },
    onModelChange() {},
  };
  Object.assign(page.doc.querySelector('[data-composer-navigation-target=reasoning]')!, {
    __reactFiber$test: { memoizedProps: props },
  });
  // 传输、DOM、草稿都经由真实功能入口；这个内存 fetch 不会向网站发送消息。
  page.win.fetch = async (_url, init) => {
    efforts.push(JSON.parse(String(init?.body)).thinking_effort);
    return new Response(
      new ReadableStream<Uint8Array>({
        start(control) {
          streams.push(control);
        },
      }),
      { headers: { 'Content-Type': 'text/event-stream' } },
    );
  };
  const row = page.state.parentElement!;
  const unit = page.doc.createElement('div');
  unit.setAttribute('data-chatgpt-search-unit-key', 'first:0:user');
  const bubble = page.doc.createElement('p');
  bubble.setAttribute('data-user-message-bubble', 'true');
  unit.append(bubble);
  row.append(unit);
  const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  async function issue(n: number, text: string) {
    row.dataset.turnKey = 'turn-' + n;
    unit.setAttribute('data-chatgpt-search-message-ids', id(n));
    bubble.textContent = text;
    page.state.setAttribute('data-talvt-turn-state', 'running');
    page.button.type = 'button';
    page.button.setAttribute('aria-label', 'Stop');
    await page.win.fetch('https://chatgpt.com/backend-api/f/conversation', {
      method: 'POST',
      body: JSON.stringify({
        model: props.selectedModel.slug,
        thinking_effort: props.selectedModel.thinkingEffort,
        conversation_id: 'test-only',
        messages: [{ id: id(n), author: { role: 'user' } }],
      }),
    });
  }
  function finish(n: number, terminal: boolean) {
    page.state.setAttribute('data-talvt-turn-state', 'complete');
    page.button.type = 'submit';
    page.button.setAttribute('aria-label', 'Send');
    const data = terminal ? '{"type":"turn_complete"}' : '[DONE]';
    streams[n - 1]!.enqueue(new TextEncoder().encode('data: ' + data + '\n\n'));
    streams[n - 1]!.close();
  }
  async function until(check: () => boolean) {
    const until = Date.now() + 2500;
    while (!check() && Date.now() < until) await new Promise((resolve) => setTimeout(resolve, 15));
    assert.ok(
      check(),
      page.doc.querySelector('[data-cgt-queue]')?.shadowRoot?.querySelector('[role=status]')
        ?.textContent ?? '队列事件',
    );
  }
  try {
    new SendingController(page.ctx);
    await issue(1, '公开图示');
    page.button.addEventListener('click', (event) => {
      event.preventDefault();
      if (page.button.getAttribute('aria-label') !== 'Send') return;
      const text = plainDraft(page.doc);
      assert.ok(text);
      sent.push(text);
      page.field.replaceChildren(page.doc.createElement('p'));
      void issue(sent.length + 1, text);
    });
    assert.ok(page.key());
    page.field.firstElementChild!.textContent = '第二个任务';
    assert.ok(page.key());
    // 用户在第一轮生成中把后续消息改成 Medium，两个队首应走出队时的档位。
    props.selectedModel.thinkingEffort = 'standard';
    const photo = page.doc.createElement('img');
    photo.alt = 'Generated image';
    photo.src = 'data:image/png;base64,iVBORw0KGgo=';
    for (const [key, value] of [
      ['complete', true],
      ['naturalWidth', 64],
      ['naturalHeight', 64],
    ] as const) {
      Object.defineProperty(photo, key, { value });
    }
    row.append(photo);
    finish(1, false);
    await until(() => sent.length === 1);
    await new Promise((resolve) => setTimeout(resolve, 70));
    assert.deepEqual(sent, ['一条草稿']);
    photo.remove();
    page.state.append(page.doc.createElement('hr'), page.doc.createTextNode('一段正文'));
    await new Promise((resolve) => setTimeout(resolve, 70));
    assert.deepEqual(sent, ['一条草稿']);
    finish(2, true);
    await until(() => sent.length === 2);
    assert.deepEqual(sent, ['一条草稿', '第二个任务']);
    assert.deepEqual(efforts, ['max', 'standard', 'standard']);
    finish(3, true);
    await until(() => !page.doc.querySelector('[data-cgt-queue]'));
    page.field.firstElementChild!.textContent = '下一条手动草稿';
    assert.equal(page.key(), false);
  } finally {
    await page.close();
  }
});

test('鼠标排队、调序、连续误删与逐条撤销，恢复空队列不直接提交', async (t) => {
  const page = fixture();
  t.after(page.close);
  page.state.dataset.talvtTurnState = 'running';
  new SendingController(page.ctx);
  const queue = sessionsFor(page.doc).current().queue;
  page.field.firstElementChild!.textContent = '';
  await settlePanel();
  assert.equal(page.doc.querySelector('[data-cgt-queue]'), null);
  page.field.dispatchEvent(new page.win.Event('paste', { bubbles: true }));
  page.field.firstElementChild!.textContent = '一条草稿';
  await settlePanel();
  const panel = page.doc.querySelector('[data-cgt-queue]')!.shadowRoot!;
  const click = async (label: string, index = 0) => {
    const buttons = [...panel.querySelectorAll('button')].filter(
      (b) => (b.getAttribute('aria-label') || b.textContent) === label,
    );
    buttons[index]!.click();
    await settlePanel();
  };
  await click('加入队列');
  assert.equal(plainDraft(page.doc), '');
  page.field.firstElementChild!.textContent = '优先处理';
  page.field.dispatchEvent(new page.win.Event('input', { bubbles: true }));
  await settlePanel();
  await click('加到队尾');
  await click('展开队列');
  await click('上移', 1);
  assert.deepEqual(
    queue.items.map((i) => i.text),
    ['优先处理', '一条草稿'],
  );
  await click('移除');
  await click('移除');
  assert.equal(queue.items.length, 0);
  await click('撤销移除');
  await click('撤销移除');
  assert.deepEqual(
    queue.items.map((i) => i.text),
    ['优先处理', '一条草稿'],
  );
  assert.ok(queue.paused);
  assert.equal(queue.attempt, null);
});
