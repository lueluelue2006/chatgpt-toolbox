import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { normalizeLines } from '../../site/input/text.ts';
import { classifyNativeSend, rememberBindings } from '../../site/input/keymap.ts';
import { watchKeyboardAccount } from '../../site/input/keyboard-scope.ts';
import { parseChordLabel } from '../../core/shortcuts.ts';
import { decodeDraftTicket } from './copy-draft.ts';
import { installKeyboard } from './keyboard.ts';
import { prefixText } from './prompts.ts';

test('官网快捷键显示兼容 Mac 组合、Enter 的别名以及空记录', () => {
  assert.equal(parseChordLabel('⌘⏎'), 'Meta+Enter');
  assert.equal(parseChordLabel('⇧⌘O'), 'Shift+Meta+KeyO');
  assert.equal(parseChordLabel('Ctrl + Return'), 'Ctrl+Enter');
  assert.equal(parseChordLabel('⇧Esc'), 'Shift+Escape');
  assert.equal(parseChordLabel(''), null);
});

test('Prompt 保留用户写的引号、代码和空行，各原生换行以 LF 表示', () => {
  assert.equal(prefixText('翻译 "x\\y"'), '翻译 "x\\y"\n');
  assert.equal(prefixText('解释\r\n\r\n'), '解释\n\n');
  assert.equal(normalizeLines('a\rb\r\nc\n'), 'a\nb\nc\n');
});

test('复制的提示词仅在短期内可恢复，原样保留临时聊天标志和换行', () => {
  const draft = { text: 'a\nb', time: 2500, temporary: true };
  assert.deepEqual(decodeDraftTicket(JSON.stringify(draft), 2600), draft);
  assert.equal(decodeDraftTicket(JSON.stringify(draft), 99_000), null);
  assert.equal(decodeDraftTicket(JSON.stringify({ ...draft, temporary: 'yes' }), 2600), null);
});

async function form(state: string) {
  const win = new TestWindow({ url: 'https://chatgpt.com/c/example' }) as unknown as Window &
    typeof globalThis;
  const doc = win.document;
  let account = 'a'.repeat(64);
  await new Promise<void>((ready) => {
    watchKeyboardAccount(
      doc,
      {
        capture: () => {
          const seen = account;
          return () => account === seen;
        },
        read: async () => account,
        watch: () => () => {},
      },
      {
        changed: ready,
        error(error) {
          throw error;
        },
      },
    );
  });
  doc.body.innerHTML = `<main data-app-shell-active-page="true"><section data-turn-key="after-image">
    <div data-talvt-turn-state="${state}"><img alt="Generated image"><button aria-label="Stop">旧轮控件</button></div>
    </section><form data-composer-placement="thread"><div data-composer-markdown contenteditable="true" tabindex="0">新草稿</div>
    <button type="submit" aria-label="Send">Send</button></form></main>`;
  const button = doc.querySelector<HTMLButtonElement>('form button')!;
  let clicks = 0;
  button.addEventListener('click', (event) => {
    clicks++;
    event.preventDefault();
  });
  const field = doc.querySelector<HTMLElement>('[contenteditable]')!;
  field.focus();
  const controller = new win.AbortController();
  const ctx: FeatureContext = {
    win,
    doc,
    signal: controller.signal,
    onCleanup() {},
    notify() {},
    report() {},
    diagnose() {},
    settings: { get: (_key, value) => value, set() {}, watch: () => () => {} },
  };
  const key = (modifiers: KeyboardEventInit = { metaKey: true }) =>
    new win.KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      ...modifiers,
      bubbles: true,
      cancelable: true,
    });
  return {
    ctx,
    key,
    field,
    clickCount: () => clicks,
    switchAccount: () => {
      account = 'b'.repeat(64);
    },
  };
}

test('图片已完成且输入框有下一条草稿时 ⌘Enter 只点击一次真实发送按钮', async () => {
  const { ctx, key, field, clickCount } = await form('complete');
  rememberBindings(ctx.doc, { send: 'Meta+Enter', background: '' });
  installKeyboard(ctx, () => false);
  const event = key();
  field.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(clickCount(), 1);
});

test('仍在生成或输入法正在选词时，输入增强把按键留给队列或输入法', async () => {
  const first = await form('streaming');
  rememberBindings(first.ctx.doc, { send: 'Meta+Enter', background: '' });
  installKeyboard(first.ctx, () => false);
  const active = first.key();
  first.field.dispatchEvent(active);
  assert.equal(active.defaultPrevented, true);
  assert.equal(first.clickCount(), 0);
  const second = await form('complete');
  rememberBindings(second.ctx.doc, { send: 'Meta+Enter', background: '' });
  installKeyboard(second.ctx, () => true);
  assert.equal(second.field.dispatchEvent(second.key()), true);
  assert.equal(second.clickCount(), 0);
});

test('未读过官网设置、或官网的后台键冲突时，⌘Enter 都只点一次前台发送', async () => {
  const { ctx, key, field, clickCount } = await form('complete');
  assert.equal(classifyNativeSend(ctx.doc, key()), 'unknown');
  installKeyboard(ctx, () => false);
  assert.equal(field.dispatchEvent(key()), false);
  rememberBindings(ctx.doc, { send: 'Meta+Enter', background: 'Meta+Enter' });
  assert.equal(classifyNativeSend(ctx.doc, key()), 'unknown');
  assert.equal(field.dispatchEvent(key()), false);
  assert.equal(clickCount(), 2);
});

test('切换账户时丢弃上一账户的键位，自己的 ⌘Enter 前台发送继续生效', async () => {
  const { ctx, key, field, clickCount, switchAccount } = await form('complete');
  rememberBindings(ctx.doc, { send: 'Meta+Enter', background: '' });
  assert.equal(classifyNativeSend(ctx.doc, key()), 'send');
  installKeyboard(ctx, () => false);
  switchAccount();
  assert.equal(classifyNativeSend(ctx.doc, key()), 'unknown');
  assert.equal(field.dispatchEvent(key()), false);
  assert.equal(clickCount(), 1);
});

test('普通 Enter 在未知绑定和官网默认发送两种情况下都只换行，并阻止官网再解释按键', async () => {
  const { ctx, key, field, clickCount } = await form('complete');
  let breaks = 0;
  Object.defineProperty(ctx.doc, 'execCommand', {
    value: (op: string) => {
      assert.equal(op, 'insertLineBreak');
      breaks++;
      return true;
    },
  });
  let siteKeys = 0;
  ctx.doc.addEventListener('keydown', () => siteKeys++, true);
  installKeyboard(ctx, () => false);
  field.dispatchEvent(key({}));
  rememberBindings(ctx.doc, { send: 'Enter', background: 'Meta+Enter' });
  field.dispatchEvent(key({}));
  assert.equal(breaks, 2);
  assert.equal(siteKeys, 0);
  assert.equal(clickCount(), 0);
});

test('Dot 里回车和 ⌘Enter 都能发送，⇧Enter 换行，选词时的回车不发送；改过按键就听用户的', async () => {
  const { ctx, key, field, clickCount } = await form('complete');
  ctx.win.history.replaceState(null, '', '/dots/a~b');
  ctx.doc.querySelector('form')!.setAttribute('data-composer-body', '');
  let breaks = 0;
  Object.defineProperty(ctx.doc, 'execCommand', { value: () => !!++breaks });
  installKeyboard(ctx, () => false);
  assert.equal(field.dispatchEvent(key({ shiftKey: true })), true, '⇧Enter 留给官网换行');
  field.dispatchEvent(key({ isComposing: true }));
  field.dispatchEvent(key({ repeat: true }));
  assert.deepEqual([clickCount(), breaks], [0, 0]);
  assert.equal(field.dispatchEvent(key({})), false);
  assert.deepEqual([clickCount(), breaks], [1, 0]);
  const mac = /^Mac/.test(navigator.platform);
  field.dispatchEvent(key(mac ? { metaKey: true } : { ctrlKey: true }));
  assert.deepEqual([clickCount(), breaks], [2, 0]);
  ctx.settings.get = <T>() => 'Meta+Enter' as T;
  field.dispatchEvent(key({}));
  assert.deepEqual([clickCount(), breaks], [2, 1]);
  field.dispatchEvent(key({ metaKey: true }));
  assert.deepEqual([clickCount(), breaks], [3, 1]);
});

test('中文确认候选词和紧接 compositionend 的回车均不进入发送流程', async () => {
  const { ctx, field, key, clickCount } = await form('complete');
  let siteKeys = 0;
  ctx.doc.addEventListener('keydown', () => siteKeys++, true);
  installKeyboard(ctx, () => false);
  const compose = (type: string) =>
    field.dispatchEvent(new ctx.win.CompositionEvent(type, { bubbles: true }));
  compose('compositionstart');
  assert.equal(field.dispatchEvent(key({ isComposing: true })), true);
  compose('compositionend');
  assert.equal(field.dispatchEvent(key({})), false);
  assert.equal(clickCount(), 0);
  assert.equal(siteKeys, 0);
  field.dispatchEvent(new ctx.win.KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
  field.dispatchEvent(key());
  assert.equal(clickCount(), 1);
});

test('图片上传中按翻译键只加一次提示词，传完后才发送，可在等待时改字或移除图片', async (t) => {
  const { ctx, field, clickCount } = await form('complete');
  const { doc, win } = ctx;
  t.after(() => win.close());
  ctx.settings.get = <T>(key: string, fallback: T) =>
    key === 'input.shortcut.zh' ? ('Ctrl+KeyZ' as T) : fallback;
  Object.defineProperty(doc, 'execCommand', {
    value(name: string, _ui: boolean, text: string) {
      assert.equal(name, 'insertText');
      field.textContent = text + field.textContent;
      return true;
    },
  });
  const tray = doc.createElement('div');
  tray.setAttribute('data-composer-attachments', '');
  field.before(tray);
  installKeyboard(ctx, () => false);
  const translate = () =>
    field.dispatchEvent(
      new win.KeyboardEvent('keydown', {
        key: 'z',
        code: 'KeyZ',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
  const frame = () => new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
  const attach = () => {
    tray.setAttribute('data-visible-attachments', '');
    tray.innerHTML =
      '<div role="progressbar"></div><button aria-label="Remove screenshot.png"></button>';
  };
  field.replaceChildren();
  assert.equal(translate(), true);
  assert.equal(field.textContent, '');
  attach();
  assert.equal(translate(), false);
  assert.equal(translate(), false);
  await frame();
  assert.equal(field.textContent, '翻译成中文');
  assert.equal(clickCount(), 0);
  tray.querySelector('[role=progressbar]')!.remove();
  await frame();
  assert.equal(clickCount(), 1);

  for (const change of ['edit', 'remove']) {
    field.replaceChildren();
    attach();
    translate();
    await frame();
    if (change === 'edit') {
      field.dispatchEvent(new win.InputEvent('beforeinput', { bubbles: true }));
      field.textContent = '另一份草稿';
    } else {
      tray.removeAttribute('data-visible-attachments');
      tray.querySelector('button')!.remove();
    }
    tray.querySelector('[role=progressbar]')!.remove();
    await frame();
    assert.equal(clickCount(), 1);
  }
});
