import type { FeatureContext } from '../../core/feature.ts';
import { matchesShortcut } from '../../core/shortcuts.ts';

export const ADD = 'sending.queueShortcut';
export const IMMEDIATE = 'sending.steerShortcut';

/** 首次打开时可能还没有该账号的原生按键快照。只承认用户配置的带修饰键发送／排队组合，
 * 普通回车继续保留原生换行语义。有原生快照时始终按官网实际的键位处理。 */
export function usesSendShortcut(ctx: FeatureContext, event: KeyboardEvent): boolean {
  return (
    (event.metaKey || event.ctrlKey) && matchesShortcut(event, ctx.settings.get(ADD, 'Meta+Enter'))
  );
}
