import { tr } from '../../core/i18n.ts';
import { activeConversation } from '../../site/page.ts';
import { readSendState, type SendState } from '../../site/sending.ts';
import type { TurnObservation } from '../../site/turn-requests.ts';
import { captureActiveIdentity } from '../../storage/account.ts';
import { Generation } from './generation.ts';
import { ConversationQueue } from './queue-state.ts';

export interface Session {
  queue: ConversationQueue;
  run: Generation;
}

const books = new WeakMap<Document, Sessions>();
const SWITCHED = tr('已切换会话。回来后请核对并点继续。');

/** 关开总开关只更换监听器。待发文字仍与该标签页一起存活，刷新后正常清空。 */
export function sessionsFor(doc: Document): Sessions {
  let sessions = books.get(doc);
  if (!sessions) {
    sessions = new Sessions(doc);
    books.set(doc, sessions);
  }
  return sessions;
}

/** 页面刷新将自然清空此表；队列不会写入网站或油猴存储。路由变更会暂停旧会话，避免串发。 */
export class Sessions {
  private readonly entries = new Map<string, Session>();
  private readonly requests = new Map<string, Session>();
  private readonly doc: Document;
  private currentKey = '';
  private currentOwner = 0;
  private currentHome = false;
  private pendingHome: { key: string; session: Session; resume: boolean } | null = null;
  private serial = 0;
  private guest = 0;
  private readonly owners = new Map<number, () => boolean>();

  constructor(doc: Document) {
    this.doc = doc;
  }

  get awaitingQueue(): boolean {
    return !!this.pendingHome?.session.queue.items.length;
  }

  /** SPA 可在同一个首页地址切换账户。只比较官网身份，队列中的文字和官网账号都不写到磁盘。 */
  private owner(): number {
    for (const [key, valid] of this.owners) {
      if (valid()) return key;
    }
    const valid = captureActiveIdentity(this.doc);
    if (valid) {
      const key = ++this.serial;
      this.owners.set(key, valid);
      return key;
    }
    if (!this.guest || this.owners.has(this.currentOwner)) this.guest = ++this.serial;
    return this.guest;
  }

  suspend(): void {
    this.pendingHome = null;
    this.requests.clear();
    for (const session of this.entries.values()) {
      session.run.stopped = true;
      if (!session.queue.items.length) continue;
      session.queue.paused = tr('功能已停用过，请核对队列后继续。');
    }
  }

  private session(key: string): Session {
    const known = this.entries.get(key);
    if (known) return known;
    // 原请求可能先于地址切换，也可能在用户浏览另一对话时才结束。保留近期的轮次回执。
    // 含有用户待发文字的会话不参与淘汰。
    if (this.entries.size >= 32) {
      for (const [oldKey, old] of this.entries) {
        if (oldKey !== this.currentKey && !old.queue.items.length) {
          this.entries.delete(oldKey);
          break;
        }
      }
    }
    const created = { run: new Generation(), queue: new ConversationQueue() };
    this.entries.set(key, created);
    return created;
  }

  /** 首页派发后，地址可能早于用户消息出现。只在紧接着的同账户新地址等这条消息，
   * 期间的网络回执仍写入原会话。再次换页、提交新请求或停止后不再接管。 */
  private claimHome(key: string, id: string, view?: SendState): void {
    const pending = this.pendingHome;
    if (!pending) return;
    const { session } = pending;
    const { run, queue } = session;
    const target = this.entries.get(key);
    if (
      (run.conversation && run.conversation !== id) ||
      target?.run.requestId ||
      target?.run.stopped ||
      target?.queue.attempt
    ) {
      this.pendingHome = null;
      return;
    }
    if (queue.items.length && target?.queue.editing) return;
    const tail = view ?? readSendState(this.doc);
    if (!run.message || run.message !== (tail.userId ?? tail.turnKey)) return;
    if (
      (queue.anchor && queue.anchor !== tail.turnKey) ||
      (target?.queue.anchor && target.queue.anchor !== tail.turnKey)
    )
      return;
    this.pendingHome = null;
    if (pending.resume && queue.paused === SWITCHED) queue.paused = '';
    // 地址切换的间隙也可以入队。保留原顺序和手动暂停状态，不接管已在提交的队首。
    if (target?.queue.items.length) {
      if (!queue.items.length) session.queue = target.queue;
      else {
        for (const item of target.queue.items) queue.add(item.text, queue.anchor);
        queue.paused ||= target.queue.paused;
      }
    }
    this.entries.set(key, session);
    this.entries.delete(pending.key);
  }

  current(view?: SendState): Session {
    const id = activeConversation(this.doc);
    const owner = this.owner();
    const key = `${owner}#${id ?? `home:${this.doc.location.pathname}`}`;
    const previous = this.entries.get(this.currentKey);
    if (key !== this.currentKey) this.pendingHome = null;
    if (key !== this.currentKey && previous) {
      const canMigrate =
        this.currentHome && owner === this.currentOwner && id && !this.entries.has(key);
      if (canMigrate && previous.run.conversation === id) {
        this.entries.set(key, previous);
        this.entries.delete(this.currentKey);
      } else {
        if (canMigrate && !previous.run.conversation && previous.run.message) {
          this.pendingHome = {
            key: this.currentKey,
            session: previous,
            resume: !previous.queue.paused,
          };
        }
        if (previous.queue.items.length) previous.queue.pause(SWITCHED);
        else if (this.currentHome || !previous.run.requestId) this.entries.delete(this.currentKey);
      }
    }
    if (id) this.claimHome(key, id, view);
    this.currentKey = key;
    this.currentOwner = owner;
    this.currentHome = !id;
    const session = this.session(key);
    const { run, queue } = session;
    // 跳转时旧页面可能仍在显示；迟到的服务器会话标识与地址冲突时不可自动发送。
    if (id && run.conversation && run.conversation !== id && queue.items.length)
      queue.pause(SWITCHED);
    // 回到同一对话时，别的标签可能已开始全新一轮。旧轮的回执无法确认眼前这轮。
    if (
      !queue.items.length &&
      view?.nativeReply === 'responding' &&
      view.turnKey &&
      run.turn &&
      view.turnKey !== run.turn &&
      (run.ended || run.failed || run.stopped)
    )
      session.run = new Generation();
    return session;
  }

  observe(event: TurnObservation, view: SendState): void {
    if (event.kind === 'prepare' || event.mode === 'live') return;
    const current = this.current(view);
    const id = activeConversation(this.doc);
    let session = this.requests.get(event.requestId);
    if (event.phase === 'dispatch') {
      const target =
        event.conversationId && id && event.conversationId !== id
          ? `${this.currentOwner}#${event.conversationId}`
          : null;
      session = target
        ? event.kind === 'send'
          ? this.session(target)
          : this.entries.get(target)
        : current;
      if (!session) return;
      this.requests.set(event.requestId, session);
      // 停止和插话的 JSON 响应可能没有流结束事件，保留近期的相关标识就足以核对它们。
      if (this.requests.size > 64) {
        const first = this.requests.keys().next().value;
        if (first) this.requests.delete(first);
      }
    }
    if (!session) return;
    // 网络回执始终归原会话，只有当前会话可以从屏幕认领轮次。
    session.run.observe(event, session === current ? view : undefined);
    session.queue.observe(event);
    if (event.kind === 'stop' && event.phase === 'dispatch' && session.queue.items.length) {
      session.queue.paused = tr('已请求停止，队列暂缓。');
    }
    if (
      event.phase === 'stream-end' ||
      event.phase === 'stream-error' ||
      event.phase === 'network-error'
    ) {
      this.requests.delete(event.requestId);
    }
  }
}
