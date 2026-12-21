import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { conversationMode, nativeController } from '../../site/models/controller.ts';
import { isProLevel, levelRank, steppedLevel } from '../../site/models/levels.ts';
import { readSelectedModel } from '../../site/models.ts';
import models from './index.ts';

const EFFORTS = [
  ['min', 'Light'],
  ['standard', 'Medium'],
  ['xhigh', 'Extra High'],
  ['max', 'Max'],
  ['ultra', 'Pro'],
] as const;

/** 仿照官网：模型、强度和速度档分别提交，提交后组件 props 才更新。 */
function picker(t: TestContext, path: string, selected: { slug: string; versionId: string }) {
  const browser = new Browser({ url: 'https://chatgpt.com' + path });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = `<main data-app-shell-active-page="true">
    <form data-composer-placement="${/^\/(?:\?|$)|\/project$/.test(path) ? 'home' : 'thread'}">
      <div data-composer-markdown contenteditable="true"></div>
      <button data-composer-navigation-target="reasoning">6 Luna</button>
    </form></main>`;
  const options = (slug: string, pro: boolean) =>
    EFFORTS.filter(([effort]) => pro || effort !== 'ultra').map(([thinkingEffort, title]) => ({
      slug,
      thinkingEffort,
      title,
      isAvailable: true,
    }));
  const changes: string[] = [];
  const props = {
    selectedModel: { ...selected, thinkingEffort: 'min' } as Record<string, unknown>,
    selectedServiceTier: null as string | null,
    models: {
      versionOptions: [
        { id: '6.3 Astra', label: '6.3 Astra', options: options('gpt-6.3-astra-wm', true) },
        { id: '6 Luna', label: '6 Luna', options: options('gpt-6-luna-wm', false) },
      ],
      serviceTiersByModelSlug: { 'gpt-6.3-astra-wm': [{ id: 'fast' }] },
    },
    getModelDisabledReason: (_slug: string): string | null => null,
    onModelChange(value: Record<string, unknown>) {
      changes.push(`${String(value.slug)}/${String(value.thinkingEffort)}`);
      props.selectedModel = value;
      props.selectedServiceTier = null;
    },
    onServiceTierChange(value: string) {
      changes.push('tier:' + value);
      props.selectedServiceTier = value;
    },
  };
  Object.assign(doc.querySelector('[data-composer-navigation-target]')!, {
    __reactFiber$test: { memoizedProps: props },
  });
  const lifetime = new win.AbortController();
  t.after(() => lifetime.abort());
  const notices: string[] = [];
  const ctx: FeatureContext = {
    win,
    doc,
    signal: lifetime.signal,
    onCleanup() {},
    notify: (message) => notices.push(message),
    report() {},
    diagnose() {},
    settings: { get: (_key, fallback) => fallback, set() {}, watch: () => () => {} },
  };
  const press = (code: string, extra: KeyboardEventInit = { altKey: true }) =>
    doc.body.dispatchEvent(
      new win.KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...extra }),
    );
  const settle = () => new Promise((resolve) => setTimeout(resolve, 90));
  /** 输入框旁大卡片里的三行字：模型、档位、说明。没有显示时返回 null。 */
  const card = () => {
    const box = doc.querySelector('[data-toolbox-ui="level"]')?.shadowRoot?.querySelector('.on');
    return box ? [...box.children].map((line) => line.textContent) : null;
  };
  return { doc, ctx, props, changes, notices, press, settle, card };
}

const LUNA = { slug: 'gpt-6-luna-wm', versionId: '6 Luna' };
const ASTRA = { slug: 'gpt-6.3-astra-wm', versionId: '6.3 Astra' };

test('新对话自动选 6.3 Astra Medium，再开 Fast；已有对话保留自己的档位', async (t) => {
  const home = picker(t, '/', LUNA);
  models.start(home.ctx);
  await home.settle();
  assert.deepEqual(home.changes, ['gpt-6.3-astra-wm/standard', 'tier:fast']);
  await home.settle();
  assert.equal(home.changes.length, 2);
  const thread = picker(t, '/c/example', LUNA);
  models.start(thread.ctx);
  await thread.settle();
  assert.deepEqual(thread.changes, []);
});

test('加锁项目禁用新模型时，不强行设默认档位，快捷键说明原因', async (t) => {
  const { ctx, changes, notices, press, settle, props } = picker(t, '/', LUNA);
  props.getModelDisabledReason = (slug) => (slug.endsWith('-wm') ? 'not available here' : null);
  models.start(ctx);
  await settle();
  press('Digit1');
  await settle();
  assert.deepEqual(changes, []);
  // 连当前选中的模型都被禁用，目录里读不到它，所以用通用提示。
  assert.deepEqual(notices, ['官网在这个项目里不提供 6 Luna Medium']);
});

test('用户选过档位后，新对话默认值不会再改回去', async (t) => {
  const { ctx, changes, press, settle, props } = picker(t, '/', LUNA);
  const catalog = props.models.versionOptions;
  props.models.versionOptions = catalog.slice(1);
  models.start(ctx);
  press('Digit1');
  await settle();
  assert.deepEqual(changes, ['gpt-6-luna-wm/standard']);
  props.models.versionOptions = catalog;
  ctx.doc.querySelector('button')!.setAttribute('aria-expanded', 'false');
  await settle();
  assert.equal(changes.length, 1);
});

test('换档卡片在对话页放输入框上方，在首页放下方，不挡标题', async (t) => {
  for (const [path, top, above] of [
    ['/c/one', 700, true],
    ['/', 300, false],
  ] as const) {
    const { ctx, doc, press, settle } = picker(t, path, LUNA);
    Object.defineProperty(ctx.win, 'innerHeight', { value: 768 });
    const form = doc.querySelector('form')!;
    form.getBoundingClientRect = () =>
      ({ left: 100, width: 600, top, bottom: top + 52 }) as DOMRect;
    models.start(ctx);
    press('KeyO', { metaKey: true });
    await settle();
    const box = doc
      .querySelector('[data-toolbox-ui="level"]')!
      .shadowRoot!.querySelector<HTMLElement>('.on')!;
    assert.equal(box.style.left, '400px');
    assert.equal(box.style.bottom, above ? '84px' : 'auto');
    assert.equal(box.style.top, above ? 'auto' : '368px');
  }
});

test('升档停在 Max，绝不进入 Pro；当前是 Pro 时降档回到 Max', (t) => {
  const { doc, props } = picker(t, '/c/example', ASTRA);
  const step = (effort: string, direction: 1 | -1) => {
    props.selectedModel.thinkingEffort = effort;
    return steppedLevel(nativeController(doc)!, direction)?.effort ?? null;
  };
  assert.equal(step('xhigh', 1), 'max');
  assert.equal(step('max', 1), null);
  assert.equal(step('ultra', 1), null);
  assert.equal(step('ultra', -1), 'max');
  assert.equal(step('min', -1), null);
});

test('Pro 按强度识别，-wm 型号仍是普通文字对话', (t) => {
  const { doc, props } = picker(t, '/c/example', ASTRA);
  assert.equal(conversationMode(doc), 'chat');
  assert.deepEqual(readSelectedModel(doc), {
    model: 'gpt-6.3-astra-wm',
    label: '6.3 Astra · Light',
    effort: 'min',
    pro: false,
  });
  props.selectedModel.thinkingEffort = 'ultra';
  assert.equal(readSelectedModel(doc)?.pro, true);
  assert.equal(isProLevel('gpt-6-pro', null), true);
  assert.equal(isProLevel('gpt-6-prototype', null), false);
});

test('档位从低到高依次是 1 到 6 级，换档卡片按等级上色', async (t) => {
  const rank = (title: string | null, effort: string | null, model = 'gpt-6.3-astra-wm') =>
    levelRank({ model, effort, title });
  assert.deepEqual(
    EFFORTS.map(([effort, title]) => rank(title, effort)),
    [1, 2, 4, 5, 6],
  );
  assert.equal(rank('High', 'extended'), 3);
  assert.equal(rank('Instant', null, 'gpt-6-2-instant'), 1);
  assert.equal(
    rank('Extra High', 'max', 'gpt-6-2-thinking'),
    4,
    '旧目录里 Extra High 的强度值是 max',
  );
  assert.equal(rank('Pro', null, 'gpt-6-pro'), 6);
  assert.equal(rank('超高', 'xhigh'), 4, '界面不是英文时按强度判断');
  const { ctx, doc, press, settle } = picker(t, '/c/example', ASTRA);
  models.start(ctx);
  press('KeyO', { metaKey: true });
  await settle();
  const box = doc
    .querySelector('[data-toolbox-ui="level"]')!
    .shadowRoot!.querySelector<HTMLElement>('.on')!;
  assert.equal(box.style.getPropertyValue('--rank'), 'var(--cgt-rank-2)');
});

/** 官网在临时对话里给的旧目录：没有 Luna 和 Astra，Instant 没有强度，Pro 是单独的模型名。 */
const TEMPORARY = [
  ['gpt-6-2-instant', undefined, 'Instant'],
  ['gpt-6-2-thinking', 'standard', 'Medium'],
  ['gpt-6-2-thinking', 'max', 'Extra High'],
  ['gpt-6-pro', undefined, 'Pro'],
].map(([slug, thinkingEffort, title]) => ({ slug, thinkingEffort, title, isAvailable: true }));

function legacyPicker(t: TestContext, path: string) {
  const page = picker(t, path, { slug: 'gpt-6-2-instant', versionId: 'latest' });
  page.props.selectedModel = { slug: 'gpt-6-2-instant', versionId: 'latest', thinkingEffort: null };
  Object.assign(page.props.models, {
    versionOptions: [{ id: 'latest', label: 'Latest', options: TEMPORARY }],
  });
  return page;
}

test('临时对话从 Instant 起升降档，到最高档就停，不进 Pro', async (t) => {
  const { ctx, changes, notices, press, settle, card } = legacyPicker(t, '/?temporary-chat=true');
  models.start(ctx);
  assert.equal(card(), null);
  const key = async (code: string) => {
    press(code, { metaKey: true });
    await settle();
  };
  await key('KeyI');
  assert.deepEqual(card(), ['Latest', 'Instant', '已经是最低档']);
  await key('KeyO');
  assert.deepEqual(card(), ['Latest', 'Medium', ''], '换档成功只报模型和档位');
  await key('KeyO');
  await key('KeyO');
  assert.deepEqual(changes, ['gpt-6-2-thinking/standard', 'gpt-6-2-thinking/max']);
  assert.deepEqual(card(), ['Latest', 'Extra High', '已经是最高档，Pro 请从模型菜单选']);
  assert.deepEqual(notices, [], '不再同时弹顶部提示');
  await key('KeyI');
  await key('KeyI');
  assert.equal(changes.at(-1), 'gpt-6-2-instant/null');
});

test('临时对话没有 Luna 时说明是官网不提供；普通对话的 Instant 仍不参与升降', async (t) => {
  const temporary = legacyPicker(t, '/c/example?temporary-chat=true');
  models.start(temporary.ctx);
  temporary.press('Digit1');
  await temporary.settle();
  assert.deepEqual(temporary.changes, []);
  assert.equal(temporary.card()?.[2], '官网的临时对话不提供 6 Luna Medium，可以用升降档快捷键换档');
  const ordinary = legacyPicker(t, '/c/example');
  models.start(ordinary.ctx);
  ordinary.press('KeyO', { metaKey: true });
  await ordinary.settle();
  assert.deepEqual(ordinary.changes, []);
  assert.equal(ordinary.card()?.[2], '当前模型没有可调的档位，请从模型菜单选');
});

/** 官网在加锁页仍列出全部模型，只是把新模型逐个禁用。6.2 只剩 Instant 可用。 */
function lockedPicker(t: TestContext) {
  const page = picker(t, '/g/g-p-' + 'a'.repeat(32) + '/project', LUNA);
  page.props.getModelDisabledReason = (slug) => (slug.endsWith('-wm') ? 'not available' : null);
  Object.assign(page.props.models, {
    versionOptions: [
      ...page.props.models.versionOptions,
      {
        id: '6.2',
        label: 'GPT-6.2 Sol',
        options: [
          { slug: 'gpt-6-2-instant', title: 'Instant', isAvailable: true },
          {
            slug: 'gpt-6-2-thinking-wm',
            thinkingEffort: 'standard',
            title: 'Medium',
            isAvailable: true,
          },
        ],
      },
    ],
  });
  // 缺少强度字段时服务器拒绝，选择不变。
  const commit = page.props.onModelChange;
  page.props.onModelChange = (value) => {
    if (value.thinkingEffort === undefined) return;
    commit(value);
  };
  const confirmed: (boolean | null)[] = [];
  page.ctx.diagnose = (_area, ok) => confirmed.push(ok);
  const unlock = () => {
    const button = page.doc.createElement('button');
    button.textContent = 'Lock now';
    page.doc.querySelector('main')!.prepend(button);
  };
  return { ...page, unlock, confirmed };
}

test('加锁页默认换成 6.2 Instant，之后用户自己选的档位不再改动', async (t) => {
  const { ctx, doc, props, changes, settle, unlock, confirmed, card } = lockedPicker(t);
  unlock();
  models.start(ctx);
  await settle();
  assert.deepEqual(changes, ['gpt-6-2-instant/null']);
  assert.equal(props.selectedModel.slug, 'gpt-6-2-instant');
  assert.deepEqual(confirmed, [true]);
  assert.equal(card(), null, '自动设默认档位时不弹卡片');
  props.selectedModel = { slug: 'gpt-6-thinking', versionId: '6', thinkingEffort: 'standard' };
  doc.querySelector('[data-composer-navigation-target]')!.setAttribute('aria-expanded', 'false');
  await settle();
  assert.equal(changes.length, 1);
});

const AUTO = { slug: 'gpt-6-2', versionId: 'range', thinkingEffort: null };

test('加锁聊天一直用纯 Instant：进来时、发完第一条被官网改记后都会换回来', async (t) => {
  const { ctx, doc, props, changes, settle, unlock, confirmed } = lockedPicker(t);
  const touch = () =>
    doc.querySelector('[data-composer-navigation-target]')!.setAttribute('aria-expanded', 'false');
  // 2026-12-17 实测：加锁页一进来沿用会自动推理的 gpt-6-2，按钮上同样写着 Instant。
  props.selectedModel = AUTO;
  unlock();
  models.start(ctx);
  await settle();
  assert.deepEqual(changes, ['gpt-6-2-instant/null']);
  assert.deepEqual(confirmed, [true]);
  // 发完第一条，地址变成对话，官网把档位改记回 gpt-6-2。
  const chat = '/g/g-p-' + 'a'.repeat(32) + '-locked-chats/c/local-chatgpt%3Aone';
  ctx.win.history.replaceState(null, '', chat);
  doc.querySelector('form')!.dataset.composerPlacement = 'thread';
  props.selectedModel = AUTO;
  touch();
  await settle();
  assert.equal(props.selectedModel.slug, 'gpt-6-2-instant');
  // 用户自己选的推理档不能被改掉。
  props.selectedModel = { slug: 'gpt-6-thinking', versionId: '6', thinkingEffort: 'standard' };
  touch();
  await settle();
  assert.equal(props.selectedModel.slug, 'gpt-6-thinking');
  assert.equal(changes.length, 2);
});

test('官网执意改回 gpt-6-2 时只试几次；普通对话里的 gpt-6-2 不管', async (t) => {
  const run = async (path: string) => {
    const { ctx, doc, props, changes, settle } = lockedPicker(t);
    ctx.win.history.replaceState(null, '', path);
    doc.querySelector('form')!.dataset.composerPlacement = 'thread';
    props.selectedModel = AUTO;
    props.onModelChange = (value) => {
      changes.push(value.slug + '/' + value.thinkingEffort);
      props.selectedModel = { ...AUTO };
    };
    models.start(ctx);
    const button = doc.querySelector('[data-composer-navigation-target]')!;
    for (let i = 0; i < 6; i++) {
      button.setAttribute('aria-expanded', 'false');
      await settle();
      await new Promise((resolve) => setTimeout(resolve, 1600));
    }
    return changes.length;
  };
  const locked = run('/g/g-p-' + 'a'.repeat(32) + '-locked-chats/c/one');
  const ordinary = run('/c/example');
  assert.deepEqual(await Promise.all([locked, ordinary]), [3, 0]);
});

test('从加锁页回到普通首页，重新用 6.3 Astra Medium 加 Fast', async (t) => {
  const { ctx, doc, props, changes, settle, unlock } = lockedPicker(t);
  unlock();
  models.start(ctx);
  await settle();
  props.getModelDisabledReason = () => null;
  ctx.win.history.replaceState(null, '', '/');
  doc.querySelector('[data-composer-navigation-target]')!.setAttribute('aria-expanded', 'false');
  await settle();
  assert.deepEqual(changes, ['gpt-6-2-instant/null', 'gpt-6.3-astra-wm/standard', 'tier:fast']);
});

test('临时聊天默认 6.2 Instant，不受普通新对话默认档位影响；选了官网默认就不干预', async (t) => {
  const start = async (saved: unknown) => {
    const page = legacyPicker(t, '/?temporary-chat=true');
    page.props.selectedModel = { slug: 'gpt-6-thinking', versionId: '6', thinkingEffort: 'max' };
    Object.assign(page.props.models, {
      versionOptions: [{ id: '6.2', label: 'GPT-6.2', options: TEMPORARY.slice(0, 3) }],
    });
    page.ctx.settings.get = <T>(_key: string, fallback: T) => (saved ?? fallback) as T;
    models.start(page.ctx);
    await page.settle();
    return page.changes;
  };
  const luna = { version: '6 Luna', model: 'gpt-6-luna-wm', effort: 'min', tier: null, label: 'L' };
  assert.deepEqual(await start(null), ['gpt-6-2-instant/null']);
  assert.deepEqual(await start(luna), ['gpt-6-2-instant/null']);
  assert.deepEqual(await start(false), []);
});
