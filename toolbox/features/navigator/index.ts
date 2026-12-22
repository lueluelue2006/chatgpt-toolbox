import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { NavigationApp, NEXT, PREVIOUS } from './controller.ts';

const instances = new WeakMap<Document, NavigationApp>();

export default {
  id: 'conversation-navigator',
  name: tr('长对话目录与图钉'),
  description: tr(
    '按消息跳转、返回阅读位置。用 Option 或 Alt 点击正文保存图钉，图钉保留 30 天后自动清理。',
  ),
  fields: [
    { key: PREVIOUS, kind: 'shortcut', label: tr('上一条消息'), defaultValue: 'Meta+ArrowUp' },
    { key: NEXT, kind: 'shortcut', label: tr('下一条消息'), defaultValue: 'Meta+ArrowDown' },
  ],
  actions: [
    {
      id: 'open',
      label: tr('打开对话目录'),
      menu: true,
      run(ctx) {
        instances.get(ctx.doc)?.open();
      },
    },
  ],
  start(ctx) {
    const app = new NavigationApp(ctx);
    instances.set(ctx.doc, app);
    ctx.onCleanup(() => instances.delete(ctx.doc));
  },
} satisfies Feature;
