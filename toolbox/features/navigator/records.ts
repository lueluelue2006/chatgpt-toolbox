/** 图钉只保存在本机新版数据库。每个图钉自创建起保留 30 天，到期后直接删除。 */
export const PIN_LIFETIME = 30 * 24 * 60 * 60 * 1000;

export interface TextQuote {
  exact: string;
  prefix: string;
  suffix: string;
  /** JS 和 DOM Range 都使用 UTF-16 偏移，因此可直接用于树上的文本节点。 */
  offset: number;
  focus: number;
  /** 3.9 留下的图钉按用户可见的字素计数。找到消息后才有足够文本将它换算成 DOM 偏移。 */
  graphemeOffset?: number;
}

export type NavRole = 'user' | 'assistant';

export interface Destination {
  conversation: string;
  path?: string;
  title: string;
  messageId: string;
  turnId: string;
  role: NavRole | null;
  label: string;
  quote?: TextQuote;
  /** 离对话末尾多少像素，只用来估计先滚到哪里。最终位置仍须由消息或原句核实。 */
  below?: number;
}

export interface Pin {
  id: string;
  kind: 'pin';
  created: number;
  target: Destination;
}

/** 同一张表里还有 4.x 的收藏和收藏夹。新版不显示也不改动它们，只认领图钉。 */
export function isPin(value: unknown): value is Pin & { deleted?: number } {
  return !!value && typeof value === 'object' && (value as { kind?: unknown }).kind === 'pin';
}

/** 到期的图钉，以及 4.x 标记为已移除、只等过期的图钉，都不再保留。 */
export function expired(pin: Pin & { deleted?: number }, now: number): boolean {
  return pin.deleted !== undefined || now - pin.created >= PIN_LIFETIME;
}

export function daysLeft(pin: Pin, now: number): number {
  return Math.max(1, Math.ceil((pin.created + PIN_LIFETIME - now) / 86_400_000));
}

export function pinTitle(pin: Pin): string {
  return pin.target.label || '已保存的位置';
}
