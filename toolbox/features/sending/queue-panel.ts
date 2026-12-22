import { tr } from '../../core/i18n.ts';
import { icon } from '../../core/icon.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { composer, editor } from '../../site/page.ts';
import type { Delivery } from './delivery.ts';
import { ICONS, queueRow, type IconName, type ListActions } from './queue-list.ts';
import type { ConversationQueue, QueueItem } from './queue-state.ts';
import css from './queue.css';

interface Controls {
  current(queue: ConversationQueue): boolean;
  changed(): void;
  send(): void;
  enqueue(event: MouseEvent): void;
}

interface Removed {
  item: QueueItem;
  index: number;
  anchor: string | null;
  paused: string;
}

/**
 * 平时只占输入框下面官网留白里的一行，不改变任何布局，所以不会遮住最后一行正文。
 * 点开后列表浮在输入框上方，再点、按 Esc 或点正文就收起。点输入框不收，方便接着往里加。
 */
export class QueuePanel {
  private readonly doc: Document;
  private readonly win: Window & typeof globalThis;
  private readonly controls: Controls;
  private readonly host: HTMLElement;
  private readonly strip: HTMLElement;
  private readonly card: HTMLElement;
  private readonly formSize: ResizeObserver;
  private shown: ConversationQueue | null = null;
  private expanded = false;
  private last = '';
  /** 上次画出的条数，用来认出刚加进来的一条。 */
  private drawn = 0;
  private undoTimer = 0;
  private removed: Removed[] = [];

  constructor(ctx: FeatureContext, controls: Controls) {
    this.doc = ctx.doc;
    this.win = ctx.win;
    this.controls = controls;
    this.host = this.doc.createElement('aside');
    this.host.setAttribute('aria-label', tr('消息队列'));
    this.host.dataset.cgtQueue = '';
    this.host.dataset.toolboxUi = '';
    const style = this.doc.createElement('style');
    style.textContent = css;
    this.strip = this.doc.createElement('header');
    this.card = this.doc.createElement('section');
    this.card.hidden = true;
    this.host.attachShadow({ mode: 'open' }).append(style, this.card, this.strip);
    // 列表展开时，输入框换行会变高，列表要跟着往上移。
    this.formSize = new this.win.ResizeObserver(([entry]) => {
      const height = entry?.target.getBoundingClientRect().height ?? 0;
      this.host.style.setProperty('--composer-height', height + 'px');
    });
    const options = { capture: true, signal: ctx.signal };
    this.win.addEventListener('pointerdown', (event) => this.dismiss(event), options);
    this.win.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && !event.isComposing && this.dismiss(event))
          event.stopImmediatePropagation();
      },
      options,
    );
    ctx.onCleanup(() => this.hide());
  }

  hasUndo(queue: ConversationQueue): boolean {
    return this.shown === queue && this.removed.length > 0;
  }

  hide(): void {
    this.win.clearTimeout(this.undoTimer);
    this.formSize.disconnect();
    this.removed = [];
    this.host.remove();
    this.shown = null;
    this.last = '';
  }

  /** 编辑中的内容不能因为误点别处而丢，此时只能用保存或取消结束。 */
  private dismiss(event: Event): boolean {
    if (!this.expanded || this.shown?.editing) return false;
    if (event.type === 'pointerdown') {
      const path = event.composedPath();
      const form = composer(this.doc);
      if (path.includes(this.host) || (form && path.includes(form))) return false;
    }
    this.expanded = false;
    this.controls.changed();
    return true;
  }

  private remove(queue: ConversationQueue, item: QueueItem): void {
    const index = queue.items.indexOf(item);
    const { anchor, paused } = queue;
    if (!queue.remove(item.id)) return;
    this.removed.push({ item, index, anchor, paused });
    this.win.clearTimeout(this.undoTimer);
    this.undoTimer = this.win.setTimeout(() => {
      this.removed = [];
      this.controls.changed();
    }, 8000);
  }

  private undo(queue: ConversationQueue): void {
    const record = this.removed.pop();
    if (!record) return;
    // 发送中的队首不能被挤走。恢复空队列时先暂停，避免撤销动作直接发出消息。
    if (!queue.items.length) {
      queue.anchor = record.anchor;
      queue.paused = record.paused || tr('已恢复，已暂停');
    }
    queue.items.splice(Math.max(queue.attempt ? 1 : 0, record.index), 0, record.item);
  }

  /** offer 表示正在回复且输入框有草稿，可以提供一个鼠标入队的入口。 */
  show(queue: ConversationQueue, next: Delivery, offer = false): void {
    const form = composer(this.doc);
    const { items } = queue;
    if (!form || (!items.length && !offer && !this.hasUndo(queue))) return this.hide();
    if (this.shown !== queue) {
      this.hide();
      this.expanded = false;
      this.shown = queue;
    }
    if (form.nextSibling !== this.host) form.after(this.host);
    if (!items.length) this.expanded = false;
    const open = this.expanded || !!queue.editing;
    const signature = JSON.stringify([
      open,
      offer,
      queue.editing ? 0 : this.removed.length,
      next,
      queue.paused,
      queue.attempt?.item.id,
      queue.attempt?.problem,
      queue.editing?.id,
      items,
    ]);
    if (signature === this.last) return;
    this.last = signature;
    this.strip.replaceChildren(...this.stripParts(queue, next, open, offer));
    this.drawList(queue, open);
    this.card.hidden = !open;
    this.formSize.disconnect();
    if (open) this.formSize.observe(form);
  }

  private stripParts(
    queue: ConversationQueue,
    next: Delivery,
    open: boolean,
    offer: boolean,
  ): HTMLElement[] {
    const parts: HTMLElement[] = [];
    const { attempt, items } = queue;
    if (items.length) parts.push(this.toggle(queue, next, open));
    if (attempt?.problem) {
      parts.push(
        this.button(tr('已经发出'), () => queue.resolveUncertain(true)),
        this.button(tr('仍待发送'), () => queue.resolveUncertain(false)),
      );
      return parts;
    }
    if (items.length && next.action === 'review')
      parts.push(this.button(tr('发送队首'), this.controls.send));
    else if (items.length && !queue.editing) {
      const paused = !!queue.paused;
      parts.push(
        this.button(
          paused ? tr('继续') : tr('暂停'),
          () => {
            queue.paused = paused ? '' : tr('已暂停');
          },
          paused ? 'resume' : 'pause',
        ),
      );
    }
    if (this.removed.length && !queue.editing && (!items.length || !open))
      parts.push(this.button(tr('撤销移除'), () => this.undo(queue)));
    if (offer)
      parts.push(
        this.button(items.length ? tr('加到队尾') : tr('加入队列'), this.controls.enqueue),
      );
    return parts;
  }

  private toggle(queue: ConversationQueue, next: Delivery, open: boolean): HTMLElement {
    const button = this.button(open ? tr('收起队列') : tr('展开队列'), () => {
      this.expanded = !open;
    });
    button.textContent = '';
    button.className = 'toggle';
    button.setAttribute('aria-label', open ? tr('收起队列') : tr('展开队列'));
    button.setAttribute('aria-expanded', String(open));
    button.disabled = !!queue.editing;
    const count = this.doc.createElement('strong');
    count.textContent = tr('待发 {0}', queue.items.length);
    const preview = this.doc.createElement('span');
    // 收起时只放得下一条。后面还有时写明这是“下一条”，免得以为只排了它。
    const many = queue.items.length > 1;
    const first = open ? '' : queue.items[0]!.text;
    preview.textContent = many && !open ? tr('下一条：{0}', first) : first;
    const status = this.doc.createElement('span');
    status.setAttribute('role', 'status');
    status.textContent = next.status;
    button.title = next.status;
    if (queue.paused || next.action === 'review') status.className = 'attention';
    button.append(icon(this.doc, ICONS[open ? 'down' : 'up']), count, preview, status);
    return button;
  }

  private drawList(queue: ConversationQueue, open: boolean): void {
    const scroll = this.card.querySelector('ol')?.scrollTop ?? 0;
    const added = queue.items.length > this.drawn;
    this.drawn = open ? queue.items.length : Infinity;
    this.card.replaceChildren();
    if (!open) return;
    const list = this.doc.createElement('ol');
    const button = (label: string, action: () => void, name?: IconName) =>
      this.button(label, action, name);
    const actions: ListActions = {
      current: () => this.controls.current(queue),
      changed: () => this.controls.changed(),
      remove: (item) => this.remove(queue, item),
      edit: (item) => {
        queue.startEdit(item.id);
        this.show(queue, { status: tr('编辑中，已暂缓发送'), action: 'wait' });
      },
      edited: () => editor(this.doc)?.focus({ preventScroll: true }),
    };
    for (const item of queue.items) list.append(queueRow(this.doc, queue, item, button, actions));
    this.card.append(list);
    if (this.removed.length && !queue.editing) {
      const footer = this.doc.createElement('footer');
      footer.append(
        tr('已移除 {0} 条', this.removed.length),
        this.button(tr('撤销'), () => this.undo(queue)),
      );
      this.card.append(footer);
    }
    this.card.hidden = false;
    // 列表开着时新加的排在最后，滚过去让人看到它已经排上。
    list.scrollTop = added ? list.scrollHeight : scroll;
    const input = list.querySelector('textarea');
    input?.focus({ preventScroll: true });
    input?.parentElement?.scrollIntoView?.({ block: 'nearest' });
  }

  private button(
    label: string,
    action: (event: MouseEvent) => void,
    name?: IconName,
  ): HTMLButtonElement {
    const queue = this.shown;
    const button = this.doc.createElement('button');
    button.type = 'button';
    if (name) {
      button.title = label;
      button.setAttribute('aria-label', label);
      button.append(icon(this.doc, ICONS[name]));
    } else button.textContent = label;
    button.addEventListener('click', (event) => {
      if (!queue || !button.isConnected || !this.controls.current(queue)) return;
      action(event);
      this.controls.changed();
    });
    return button;
  }
}
