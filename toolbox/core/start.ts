import { tr } from './i18n.ts';
import { installMenus } from './menus.ts';
import type { Feature } from './feature.ts';
import { openStorage } from './gm.ts';
import { createHost } from './host.ts';
import { createJournal, errorText } from './journal.ts';
import { createScope, type Scope } from './scope.ts';
import { createSettings, scopedSettings } from './settings.ts';
import { installTheme } from './theme.ts';
import { createPanel } from '../panel/panel.ts';
import { mountKeyboardPage } from '../panel/keyboard-page.ts';
import type { PanelApi } from './controls.ts';
import { reserveModelKeys } from '../features/models/reserved-keys.ts';

declare const __TOOLBOX_VERSION__: string;

/** 返回控制本标签页的把手。发布版、开发版的标签归属与重复启动保护由脚本入口决定。 */
export function startToolbox(win: Window & typeof globalThis, features: readonly Feature[]) {
  const listeners = new Set<() => void>();
  const changed = () => {
    for (const update of [...listeners]) {
      try {
        update();
      } catch (error) {
        // 有问题的视图不能在记录自身错误时再次触发同一个异常。
        listeners.delete(update);
        journal.report('toolbox', tr('更新面板'), errorText(error));
      }
    }
  };
  const journal = createJournal(changed);
  const report = (area: string, error: unknown) =>
    journal.report('toolbox', area, errorText(error));
  const root = createScope(
    () => new win.AbortController(),
    (error) => report(tr('资源清理'), error),
  );
  reserveModelKeys(win, root.signal);
  const settings = createSettings(openStorage(win), (error) => report(tr('设置监听'), error));
  let announce: (message: string) => void = () => undefined;
  const host = createHost(features, {
    win,
    root,
    journal,
    settings,
    changed,
    announce: (text) => announce(text),
  });
  const version = typeof __TOOLBOX_VERSION__ === 'string' ? __TOOLBOX_VERSION__ : tr('开发');
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  };
  const api: PanelApi = {
    version,
    ...host,
    ...journal,
    subscribe,
    settings: scopedSettings(settings, root, (error) => report(tr('设置编辑'), error)),
  };
  const panel = createPanel(win, api, root.signal);
  mountKeyboardPage(win, api, root.signal);
  announce = panel.notify;
  win.addEventListener('chatgpt-toolbox:open-settings', panel.openPreferences, {
    signal: root.signal,
  });
  onRootReady(win, root, () => {
    installTheme(win.document, root.own);
    host.start();
  });
  try {
    installMenus(features, api, root, panel.toggle);
  } catch (error) {
    report(tr('油猴菜单'), error);
  }
  // 退入浏览器前进/后退缓存时页面会整体恢复，这种离开要保留功能实例。
  win.addEventListener(
    'pagehide',
    (event) => {
      if (!event.persisted) root.end();
    },
    { signal: root.signal },
  );
  root.own(() => listeners.clear());
  return { version, togglePanel: panel.toggle, dispose: root.end };
}

function onRootReady(win: Window & typeof globalThis, scope: Scope, start: () => void): void {
  if (win.document.documentElement) {
    start();
    return;
  }
  // document-start 也可能早于 <html>。根节点一出现就交给功能，输入链路无需等待页面加载完成。
  const observer = new win.MutationObserver(() => {
    if (!win.document.documentElement || scope.signal.aborted) return;
    observer.disconnect();
    start();
  });
  observer.observe(win.document, { childList: true });
  scope.own(() => observer.disconnect());
}
