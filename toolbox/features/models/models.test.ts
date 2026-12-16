import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { conversationMode, nativeController } from '../../site/models/controller.ts';
import { isProLevel, steppedLevel } from '../../site/models/levels.ts';
import { readSelectedModel } from '../../site/models.ts';
import models from './index.ts';

const EFFORTS = [
  ['min', 'Light'],
  ['standard', 'Medium'],
  ['xhigh', 'Extra High'],
  ['max', 'Max'],
  ['ultra', 'Pro'],
] as const;

/** 仿照合并后的官网：模型、强度和速度档分别提交，提交后组件 props 才更新。 */
function picker(t: TestContext, path: string, selected: { slug: string; versionId: string }) {
  const browser = new Browser({ url: 'https://chatgpt.com' + path });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = `<main data-app-shell-active-page="true">
    <form data-composer-placement="${path === '/' ? 'home' : 'thread'}">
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
  return { doc, ctx, props, changes, notices, press, settle };
}

const LUNA = { slug: 'gpt-6-luna-wm', versionId: '6 Luna' };
const ASTRA = { slug: 'gpt-6.3-astra-wm', versionId: '6.3 Astra' };

test('新对话自动选 6.3 Astra Light，再开 Fast；已有对话保留自己的档位', async (t) => {
  const home = picker(t, '/', LUNA);
  models.start(home.ctx);
  await home.settle();
  assert.deepEqual(home.changes, ['gpt-6.3-astra-wm/min', 'tier:fast']);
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

test('合并后的 Pro 按强度识别，-wm 型号仍是普通文字对话', (t) => {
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
  const { ctx, changes, notices, press, settle } = legacyPicker(t, '/?temporary-chat=true');
  models.start(ctx);
  const key = async (code: string) => {
    press(code, { metaKey: true });
    await settle();
  };
  await key('KeyI');
  assert.deepEqual(notices, ['已经是最低档']);
  await key('KeyO');
  await key('KeyO');
  await key('KeyO');
  assert.deepEqual(changes, ['gpt-6-2-thinking/standard', 'gpt-6-2-thinking/max']);
  assert.equal(notices.at(-1), '已经是最高档，Pro 请从模型菜单选');
  await key('KeyI');
  await key('KeyI');
  assert.equal(changes.at(-1), 'gpt-6-2-instant/undefined');
});

test('临时对话没有 Luna 时说明是官网不提供；普通对话的 Instant 仍不参与升降', async (t) => {
  const temporary = legacyPicker(t, '/c/example?temporary-chat=true');
  models.start(temporary.ctx);
  temporary.press('Digit1');
  await temporary.settle();
  assert.deepEqual(temporary.changes, []);
  assert.deepEqual(temporary.notices, [
    '官网的临时对话不提供 6 Luna Medium，可以用升降档快捷键换档',
  ]);
  const ordinary = legacyPicker(t, '/c/example');
  models.start(ordinary.ctx);
  ordinary.press('KeyO', { metaKey: true });
  await ordinary.settle();
  assert.deepEqual(ordinary.changes, []);
  assert.deepEqual(ordinary.notices, ['当前模型没有可调的档位，请从模型菜单选']);
});
