import { tr } from '../../core/i18n.ts';
import type { ConversationQueue, QueueItem } from './queue-state.ts';

export const ICONS = {
  up: 'm6 15 6-6 6 6',
  down: 'm6 9 6 6 6-6',
  pause: 'M8 5v14m8-14v14',
  resume: 'M6 4v16l13-8Z',
  edit: 'm15 5 4 4M4 20l5-1L20 8a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z',
  remove: 'M6 6l12 12M6 18 18 6',
};
export type IconName = keyof typeof ICONS;

export type MakeButton = (label: string, action: () => void, icon?: IconName) => HTMLButtonElement;

export interface ListActions {
  /** 这份队列仍属于当前页面。 */
  current(): boolean;
  /** 状态已改，重新绘制。 */
  changed(): void;
  remove(item: QueueItem): void;
  edit(item: QueueItem): void;
  /** 编辑结束后把光标还给输入框。 */
  edited(): void;
}

function editRow(
  row: HTMLElement,
  queue: ConversationQueue,
  draft: { text: string },
  button: MakeButton,
  actions: ListActions,
): void {
  const input = row.ownerDocument.createElement('textarea');
  input.setAttribute('aria-label', tr('编辑待发消息'));
  input.value = draft.text;
  input.rows = Math.min(7, Math.max(2, draft.text.split('\n').length));
  const finish = (save: boolean) => {
    if (!actions.current() || queue.editing !== draft) return;
    queue.finishEdit(save);
    if (!queue.editing) actions.edited();
    actions.changed();
  };
  const save = button(tr('保存'), () => finish(true));
  save.disabled = !input.value.trim();
  input.addEventListener('input', () => {
    draft.text = input.value;
    save.disabled = !draft.text.trim();
  });
  input.addEventListener('keydown', (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    const commit = event.key === 'Enter' && (event.metaKey || event.ctrlKey);
    if (!commit && event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    finish(commit);
  });
  row.className = 'editing';
  row.append(
    input,
    save,
    button(tr('取消'), () => finish(false)),
  );
}

/** 一条待发消息。发送中的队首和编辑期间的其他条目只显示文字。 */
export function queueRow(
  doc: Document,
  queue: ConversationQueue,
  item: QueueItem,
  button: MakeButton,
  actions: ListActions,
): HTMLElement {
  const row = doc.createElement('li');
  if (queue.editing?.id === item.id) {
    editRow(row, queue, queue.editing, button, actions);
    return row;
  }
  const label = doc.createElement('span');
  // 列表里每条只占一行，多了也看得全。全文放在悬停提示里，点编辑也能看到。
  label.textContent = label.title = item.text;
  label.dir = 'auto';
  row.append(label);
  if (queue.attempt?.item === item || queue.editing) return row;
  if (queue.items.length > 1) {
    const index = queue.items.indexOf(item);
    for (const step of [-1, 1] as const) {
      const up = step < 0;
      const move = button(
        up ? tr('上移') : tr('下移'),
        () => {
          if (!queue.move(item.id, step)) return;
          const sibling = up ? row.previousElementSibling : row.nextElementSibling;
          if (sibling)
            row.parentElement!.scrollTop += step * sibling.getBoundingClientRect().height;
        },
        up ? 'up' : 'down',
      );
      move.disabled = up ? index <= (queue.attempt ? 1 : 0) : index === queue.items.length - 1;
      row.append(move);
    }
  }
  if (!queue.attempt) row.append(button(tr('编辑'), () => actions.edit(item), 'edit'));
  row.append(button(tr('移除'), () => actions.remove(item), 'remove'));
  return row;
}
