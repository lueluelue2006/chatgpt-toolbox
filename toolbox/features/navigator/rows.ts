import { tr } from '../../core/i18n.ts';
import type { Catalog } from './catalog.ts';
import { daysLeft, pinTitle, type Pin } from './records.ts';

export type Section = 'messages' | 'pins';
export interface Filters {
  section: Section;
  /** 图钉页显示全部对话，而不只是当前对话。 */
  all: boolean;
  query: string;
}
export interface NavRow {
  id: string;
  kind: 'heading' | 'message' | 'pin';
  title: string;
  /** 悬停时显示的补充说明。 */
  hint: string;
  current?: boolean;
  order?: number;
  role?: string;
}

export function rowsFor(
  filters: Filters,
  catalog: Catalog,
  pins: readonly Pin[],
  conversation: string | null,
  visible?: string,
  now = Date.now(),
): NavRow[] {
  const query = filters.query.trim().toLocaleLowerCase();
  const has = (words: string) => !query || words.toLocaleLowerCase().includes(query);
  if (filters.section === 'messages')
    return catalog.order.flatMap((id, i) => {
      const item = catalog.items.get(id);
      if (!item || !has(item.label)) return [];
      return [
        {
          id,
          kind: 'message' as const,
          title: item.label,
          hint: item.label,
          current: id === visible,
          order: i + 1,
          role: item.role,
        },
      ];
    });

  const shown = pins
    .filter(
      (pin) =>
        (filters.all || pin.target.conversation === conversation) &&
        has(pinTitle(pin) + ' ' + pin.target.title),
    )
    .sort((a, b) => (filters.all && byConversation(a, b)) || b.created - a.created);
  const rows: NavRow[] = [];
  let group: string | null = null;
  for (const pin of shown) {
    if (filters.all && group !== pin.target.conversation) {
      group = pin.target.conversation;
      const title = pin.target.title || tr('已保存对话');
      rows.push({ id: 'group-' + group, kind: 'heading', title, hint: title });
    }
    const title = pinTitle(pin);
    const hint = tr('{0}\n{1} 天后自动清理', title, daysLeft(pin, now));
    rows.push({ id: pin.id, kind: 'pin', title, hint });
  }
  return rows;
}

function byConversation(a: Pin, b: Pin): number {
  return (
    a.target.title.localeCompare(b.target.title) ||
    a.target.conversation.localeCompare(b.target.conversation)
  );
}
