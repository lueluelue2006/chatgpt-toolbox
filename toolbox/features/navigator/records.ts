import { tr } from '../../core/i18n.ts';
/** 图钉只保存在本机数据库。每个图钉自创建起保留 30 天，到期后直接删除。 */
export const PIN_LIFETIME = 30 * 24 * 60 * 60 * 1000;

export interface TextQuote {
  exact: string;
  prefix: string;
  suffix: string;
  /** JS 和 DOM Range 都使用 UTF-16 偏移，因此可直接用于树上的文本节点。 */
  offset: number;
  focus: number;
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

export function isPin(value: unknown): value is Pin {
  return !!value && typeof value === 'object' && (value as { kind?: unknown }).kind === 'pin';
}

export function expired(pin: Pin, now: number): boolean {
  return now - pin.created >= PIN_LIFETIME;
}

export function daysLeft(pin: Pin, now: number): number {
  return Math.max(1, Math.ceil((pin.created + PIN_LIFETIME - now) / 86_400_000));
}

export function pinTitle(pin: Pin): string {
  return pin.target.label || tr('已保存的位置');
}
