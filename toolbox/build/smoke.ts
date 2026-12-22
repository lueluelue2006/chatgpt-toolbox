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
  const menus = new Map<number, string>();
  const listeners = new Set<number>();
  let nextId = 0;
  Object.assign(win, {
    unsafeWindow: win,
    GM_getValue: (key: string) => values.get(key),
    GM_setValue: (key: string, value: unknown) => values.set(key, value),
    GM_addValueChangeListener: () => {
      listeners.add(++nextId);
      return nextId;
    },
    GM_removeValueChangeListener: (id: number) => listeners.delete(id),
    GM_registerMenuCommand: (label: string) => {
      menus.set(++nextId, label);
      return nextId;
    },
    GM_unregisterMenuCommand: (id: number) => menus.delete(id),
    GM_xmlhttpRequest: offline,
  });
  return { menus, listeners };
}

/** 打开面板的每一页，确认文字全是网页的语言。语言选项本身固定双语，不算在内。 */
function checkLanguage(dialog: Element, menus: Iterable<string>, lang: string) {
  const texts = [...menus];
  for (const tab of dialog.querySelectorAll<HTMLElement>('[role=tab]')) {
    tab.click();
    const copy = dialog.cloneNode(true) as Element;
    copy.querySelector('select.language')!.remove();
    texts.push(copy.textContent);
  }
  const chinese = /[\u4e00-\u9fff].{0,20}/;
  if (lang === 'zh-CN') for (const text of texts) assert.match(text, chinese);
  else for (const text of texts) assert.equal(chinese.exec(text)?.[0], undefined);
}

async function checkTab(
  source: string,
  variant: Variant,
  host: string,
  marked: boolean,
  lang = 'zh-CN',
) {
  const win = new Window({
    url: `https://${host}/${marked ? '#cgt-dev' : ''}`,
    settings: {
      disableCSSFileLoading: true,
      disableJavaScriptFileLoading: true,
      fetch: { interceptor: { beforeAsyncRequest: offline, beforeSyncRequest: offline } },
    },
  });
  win.document.documentElement.lang = lang;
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
      const dialog = root.querySelector('dialog');
      assert.ok(dialog);
      checkLanguage(dialog as unknown as Element, grants?.menus.values() ?? [], lang);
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
    if (host === 'chatgpt.com') await checkTab(source, variant, host, variant === 'dev', 'en-US');
  }
  console.log(`${name} 通过双站点入口、重复载入、面板开关与中英文界面验证。`);
}
