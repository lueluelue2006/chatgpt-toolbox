import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Window } from 'happy-dom';
import { artifactName, header, project, version, type Variant } from './userscript.ts';

type Handle = { version: string; togglePanel(): void; dispose(): void };
interface Indicators {
  __chatgptToolbox?: Handle;
  __chatgptToolboxImageSource?: string;
}

function offline(): never {
  throw new Error('离线入口验证无法访问网络');
}

function provideGrants(win: Window) {
  const values = new Map<string, unknown>();
  const menus = new Set<number>();
  const listeners = new Set<number>();
  let nextId = 0;
  const register = (active: Set<number>) => {
    active.add(++nextId);
    return nextId;
  };
  Object.assign(win, {
    unsafeWindow: win,
    GM_getValue: (key: string) => values.get(key),
    GM_setValue: (key: string, value: unknown) => values.set(key, value),
    GM_listValues: () => [...values.keys()],
    GM_deleteValue: (key: string) => values.delete(key),
    GM_addValueChangeListener: () => register(listeners),
    GM_removeValueChangeListener: (id: number) => listeners.delete(id),
    GM_registerMenuCommand: () => register(menus),
    GM_unregisterMenuCommand: (id: number) => menus.delete(id),
    GM_xmlhttpRequest: offline,
  });
  return { menus, listeners };
}

async function checkTab(source: string, variant: Variant, host: string, marked: boolean) {
  const win = new Window({
    url: `https://${host}/${marked ? '#cgt-dev' : ''}`,
    settings: {
      disableCSSFileLoading: true,
      disableJavaScriptFileLoading: true,
      fetch: { interceptor: { beforeAsyncRequest: offline, beforeSyncRequest: offline } },
    },
  });
  // 发布版走油猴授权路径，开发版走可用于单页调试的浏览器存储路径。
  const grants = variant === 'release' ? provideGrants(win) : undefined;
  const state = win as unknown as Indicators;
  const active = marked === (variant === 'dev');
  const chat = active && host === 'chatgpt.com';
  try {
    win.eval(source);
    const handle = state.__chatgptToolbox;
    assert.equal(handle?.version, chat ? version : undefined);
    assert.equal(
      state.__chatgptToolboxImageSource,
      active && host === 'x.com' ? version : undefined,
    );

    // 某些标签页会收到两次脚本，第二次载入应保留正在工作的功能、面板和设置订阅。
    const menuCount = grants?.menus.size;
    if (grants) assert.equal(grants.menus.size > 0, chat);
    win.eval(source);
    assert.equal(state.__chatgptToolbox, handle);
    assert.equal(grants?.menus.size, menuCount);
    const panels = win.document.querySelectorAll('[data-toolbox-panel-root]');
    assert.equal(panels.length, chat ? 1 : 0);
    if (chat) {
      assert.ok(handle);
      const root = panels[0]?.shadowRoot;
      assert.ok(root?.adoptedStyleSheets.length);
      handle.togglePanel();
      assert.ok(root.querySelector('dialog'));
      handle.togglePanel();
      assert.equal(root.querySelector('dialog'), null);
    }
  } finally {
    state.__chatgptToolbox?.dispose();
    await win.happyDOM.close();
  }
  if (grants) {
    assert.equal(grants.menus.size, 0);
    assert.equal(grants.listeners.size, 0);
  }
}

const [requested, ...extra] = process.argv.slice(2);
if (extra.length || (requested !== undefined && requested !== 'dev' && requested !== 'release')) {
  throw new Error('用法：node build/smoke.ts [dev|release]');
}
const variants: Variant[] = requested === undefined ? ['dev', 'release'] : [requested];
for (const variant of variants) {
  const name = artifactName(variant);
  const source = await readFile(join(project, 'dist', name), 'utf8');
  assert.ok(source.startsWith(header(variant) + '\n'), `${name} 的脚本头与当前配置不同`);
  for (const host of ['chatgpt.com', 'x.com']) {
    await checkTab(source, variant, host, false);
    await checkTab(source, variant, host, true);
  }
  console.log(`${name} 通过双站点入口、重复载入与面板开关验证。`);
}
