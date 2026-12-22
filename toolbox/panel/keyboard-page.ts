import { tr } from '../core/i18n.ts';
import type { PanelApi } from '../core/controls.ts';
import { button, element } from './dom.ts';
import { shortcutRow, type TextField } from './shortcut-row.ts';
import css from './keyboard-page.css';

const groupsInOrder = [
  tr('推理强度'),
  tr('模型切换'),
  tr('对话导航'),
  tr('Prompt 快捷键'),
  tr('图片查看器'),
  tr('发送与排队'),
] as const;
function groupIndex(key: string): number {
  if (key === 'model.lower' || key === 'model.raise') return 0;
  if (key.startsWith('model.')) return 1;
  if (key.startsWith('navigator.')) return 2;
  if (key.startsWith('input.shortcut.') && !key.endsWith('.dots')) return 3;
  if (key.startsWith('image.')) return 4;
  return 5;
}

/** 功能只声明键名、默认组合与 Prompt。官网设置和油猴管理面板共用同一份注册表及设置存储。 */
export function mountKeyboardPage(
  win: Window & typeof globalThis,
  api: PanelApi,
  signal: AbortSignal,
) {
  win.addEventListener(
    'chatgpt-toolbox:mount-shortcuts',
    (e) => {
      const target = e.target;
      if (
        !(target instanceof win.HTMLElement) ||
        target.dataset.toolboxKeyboard !== 'inline' ||
        target.shadowRoot
      )
        return;
      const local = new win.AbortController();
      const close = () => local.abort();
      signal.addEventListener('abort', close, { once: true });
      target.addEventListener(
        'chatgpt-toolbox:unmount-shortcuts',
        () => {
          close();
          signal.removeEventListener('abort', close);
        },
        { once: true },
      );
      const doc = win.document,
        root = target.attachShadow({ mode: 'open' });
      root.append(
        element(doc, 'style', css),
        element(doc, 'h2', tr('工具箱快捷键')),
        element(doc, 'p', tr('开关立即保存，修改组合后点保存。')),
      );
      const fields = api.fields().filter((f): f is TextField => typeof f.defaultValue === 'string');
      const groups = new Map<string, HTMLElement>();
      const shortcuts = fields.filter((f) => f.kind === 'shortcut');
      shortcuts.sort((a, b) => groupIndex(a.key) - groupIndex(b.key));
      for (const f of shortcuts) {
        const name = groupsInOrder[groupIndex(f.key)]!;
        let group = groups.get(name);
        if (!group) {
          group = element(doc, 'section');
          groups.set(name, group);
          if (groupIndex(f.key) === 1) {
            const details = element(doc, 'details');
            details.append(element(doc, 'summary', name), group);
            root.append(details);
          } else {
            group.append(element(doc, 'h3', name));
            root.append(group);
          }
        }
        const prompt = fields.find(
          (p) =>
            p.kind === 'multiline' && p.key === f.key.replace('input.shortcut.', 'input.prompt.'),
        );
        group.append(shortcutRow(doc, api.settings, f, prompt, local.signal));
      }
      // 诊断和非快捷键设置仍可通过油猴入口找到。官网快捷键页优先展示可直接操作的键位。
      root.append(
        button(doc, tr('其他工具箱设置'), () =>
          win.dispatchEvent(new win.Event('chatgpt-toolbox:open-settings')),
        ),
      );
    },
    { signal },
  );
}
