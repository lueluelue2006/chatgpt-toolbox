import { tr } from '../../core/i18n.ts';
import type { NavRow } from './rows.ts';

type Action = (row: NavRow, action: 'open' | 'remove') => void;
const HEIGHT = 30;

/** 长会话的可见条数只由面板高度决定。离开窗口的按钮卸载，完整目录仍保留纯值索引。 */
export class WindowedList {
  readonly outer: HTMLDivElement;
  private inner: HTMLDivElement;
  private rows: NavRow[] = [];
  private start = -1;
  private end = -1;
  private doc: Document;
  private action: Action;
  private selectedId: string | null = null;
  constructor(doc: Document, action: Action) {
    this.doc = doc;
    this.action = action;
    this.outer = doc.createElement('div');
    this.outer.className = 'nav-scroll';
    this.outer.setAttribute('aria-label', tr('目录条目'));
    this.outer.tabIndex = 0;
    this.inner = doc.createElement('div');
    this.inner.className = 'nav-space';
    this.outer.append(this.inner);
    this.outer.addEventListener('scroll', () => this.draw(), { passive: true });
  }
  set(rows: NavRow[]): void {
    this.rows = rows;
    this.start = -1;
    this.inner.style.height = Math.max(HEIGHT, rows.length * HEIGHT) + 'px';
    this.draw();
  }
  jump(where: 'first' | 'previous' | 'next' | 'last'): void {
    const entries = this.rows.filter((row) => row.kind !== 'heading');
    const current = entries.findIndex((row) => row.current);
    const selected =
      current >= 0 ? current : entries.findIndex((row) => row.id === this.selectedId);
    const at =
      where === 'first'
        ? 0
        : where === 'last'
          ? entries.length - 1
          : Math.min(entries.length - 1, Math.max(0, selected + (where === 'previous' ? -1 : 1)));
    const row = entries[at];
    if (row) {
      this.selectedId = row.id;
      this.action(row, 'open');
    }
  }
  draw(): void {
    const visible = Math.ceil((this.outer.clientHeight || 400) / HEIGHT);
    const start = Math.max(
      0,
      Math.min(
        Math.max(0, this.rows.length - visible),
        Math.floor(this.outer.scrollTop / HEIGHT) - 2,
      ),
    );
    const end = Math.min(
      this.rows.length,
      start + Math.ceil((this.outer.clientHeight || 400) / HEIGHT) + 5,
    );
    if (start === this.start && end === this.end) return;
    this.start = start;
    this.end = end;
    const fragment = this.doc.createDocumentFragment();
    for (let i = start; i < end; i++) {
      const row = this.rows[i];
      if (row) fragment.append(this.makeRow(row, i));
    }
    if (!this.rows.length) {
      const empty = this.doc.createElement('p');
      empty.className = 'empty';
      empty.textContent = tr('此处暂无条目');
      fragment.append(empty);
    }
    this.inner.replaceChildren(fragment);
  }
  private makeRow(row: NavRow, index: number): HTMLElement {
    const el = this.doc.createElement('div');
    el.className = 'nav-row';
    el.style.top = index * HEIGHT + 'px';
    if (row.current) el.classList.add('current');
    if (row.kind === 'heading') {
      el.classList.add('group');
      el.textContent = row.title;
      return el;
    }
    const open = this.doc.createElement('button');
    open.type = 'button';
    open.className = 'entry';
    open.title = row.hint;
    if (row.current) open.setAttribute('aria-current', 'location');
    const small = this.doc.createElement('small');
    small.textContent = row.order === undefined ? '' : row.order + '.';
    el.dataset.role = row.role ?? row.kind;
    const title = this.doc.createElement('span');
    title.textContent = row.title;
    open.append(small, title);
    open.onclick = () => {
      this.selectedId = row.id;
      this.action(row, 'open');
    };
    el.append(open);
    if (row.kind === 'pin') {
      const remove = this.doc.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = '×';
      remove.title = tr('移除图钉');
      remove.setAttribute('aria-label', tr('移除图钉'));
      remove.onclick = () => this.action(row, 'remove');
      el.append(remove);
    }
    return el;
  }
}
