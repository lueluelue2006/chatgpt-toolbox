import {
  mountedMessages,
  readingScroller,
  viewportFor,
  type NavMessage,
} from '../../site/navigation.ts';
import type { Destination } from './records.ts';

/** below 是消息离对话末尾的距离。早期内容补在前面，离开头多远会变，离末尾多远不变。 */
export type Item = Omit<NavMessage, 'element'> & { below?: number };

/** 官网只挂载一段消息。通过现场顺序和重叠项拼接索引，已卸载的消息不持有 DOM 引用。 */
export function weave(
  known: readonly string[],
  visible: readonly string[],
  earlier = false,
): string[] {
  if (!known.length) return [...visible];
  if (!visible.length) return [...known];
  const existing = new Set(known);
  const before = new Map<string, string[]>();
  const discovered = new Set<string>();
  let pending: string[] = [],
    last: string | null = null;
  for (const key of visible) {
    if (existing.has(key)) {
      if (pending.length) before.set(key, pending);
      pending = [];
      last = key;
    } else if (!discovered.has(key)) {
      pending.push(key);
      discovered.add(key);
    }
  }
  if (!last) return earlier ? [...pending, ...known] : [...known, ...pending];
  const next: string[] = [];
  for (const key of known) {
    for (const entry of before.get(key) ?? []) next.push(entry);
    next.push(key);
    if (key === last) for (const entry of pending) next.push(entry);
  }
  return next;
}

export function matches(
  item: Pick<Item, 'key' | 'aliases' | 'role' | 'turnId'>,
  target: Destination,
): boolean {
  if (target.role && target.role !== item.role) return false;
  if (target.messageId)
    return item.key === target.messageId || item.aliases.includes(target.messageId);
  return !!target.turnId && target.turnId === item.turnId;
}

export class Catalog {
  readonly doc: Document;
  order: string[] = [];
  items = new Map<string, Item>();
  mounted: NavMessage[] = [];
  constructor(doc: Document) {
    this.doc = doc;
  }

  reset(): void {
    this.order = [];
    this.items.clear();
    this.mounted = [];
  }

  refresh(earlier = false): void {
    const mounted = mountedMessages(this.doc);
    this.mounted = mounted;
    this.order = weave(
      this.order,
      mounted.map((item) => item.key),
      earlier,
    );
    const scroller = readingScroller(this.doc, mounted[0]?.element);
    const end = scroller.scrollHeight - scroller.scrollTop + viewportFor(scroller).line;
    for (const { element, ...item } of mounted)
      this.items.set(item.key, { ...item, below: end - element.getBoundingClientRect().top });
  }

  /** 滚动时只在已挂载的有序条目中二分，避免长回复每一帧把所有正文重新扫一遍。 */
  current(): NavMessage | undefined {
    if (!this.mounted.length) return undefined;
    const scroller = readingScroller(this.doc, this.mounted[0]?.element);
    const { line } = viewportFor(scroller);
    let low = 0;
    let high = this.mounted.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if ((this.mounted[mid]?.element.getBoundingClientRect().top ?? Infinity) <= line)
        low = mid + 1;
      else high = mid;
    }
    return this.mounted[Math.max(0, low - 1)];
  }

  find(target: Destination): NavMessage | undefined {
    const byId = this.mounted.filter((item) => matches(item, target));
    if (byId.length === 1) return byId[0];
    // 老钉可能来自另一代官网标识。仅在同一会话内，足够长的原句唯一出现时使用文字兜底。
    const quote = target.quote?.exact;
    if (!quote || quote.length < 16) return undefined;
    const hits = (byId.length ? byId : this.mounted).filter(
      (item) =>
        (!target.role || item.role === target.role) && item.element.textContent?.includes(quote),
    );
    return hits.length === 1 ? hits[0] : undefined;
  }

  known(target: Destination): Item | undefined {
    const direct = this.items.get(target.messageId);
    if (direct) return direct;
    const hits = [...this.items.values()].filter((item) => matches(item, target));
    return hits.length === 1 ? hits[0] : undefined;
  }
}
