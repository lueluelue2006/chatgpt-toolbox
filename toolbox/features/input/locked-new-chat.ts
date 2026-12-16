import type { FeatureContext } from '../../core/feature.ts';
import { openLockedComposer } from '../../site/input/locked-new-chat.ts';
import { watchNewChatGesture } from '../../site/tools/sidebar.ts';

/** 官网在加锁聊天里按 ⌘⇧O 会跳回普通首页，新内容就离开了加锁项目。改为留在同一个加锁项目里新建。 */
export function installLockedNewChat(ctx: FeatureContext): void {
  const { doc, win, signal } = ctx;
  watchNewChatGesture(doc, signal, (event) => {
    if (!(event instanceof win.KeyboardEvent) || !openLockedComposer(doc)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  });
}
