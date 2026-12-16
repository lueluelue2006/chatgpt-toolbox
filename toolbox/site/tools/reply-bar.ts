import { TURN_SELECTOR } from '../page.ts';
import { firstCommittedProps } from '../react.ts';
import { object } from '../turn-metadata.ts';

/** 回复下方的操作栏。“…”按钮和复制等按钮同排，它的父元素就是这一排。 */
export const REPLY_BAR_MORE = `${TURN_SELECTOR} .turn-action-controls [data-markdown-copy="exclude"] > button[aria-haspopup="menu"]`;

/** 官网把同一轮各条消息的时间放在轮次组件上，“…”菜单顶部显示的就是助手那一条。 */
export function replySentAt(more: Element): number | null {
  const props = firstCommittedProps(more, (p) => Array.isArray(p.timestampTurns));
  const entries = (props?.timestampTurns as unknown[] | undefined) ?? [];
  const reply = object(entries.findLast((entry) => object(entry)?.role !== 'user'));
  const at = reply?.sentAtMs;
  return typeof at === 'number' && Number.isFinite(at) && at > 0 ? at : null;
}
