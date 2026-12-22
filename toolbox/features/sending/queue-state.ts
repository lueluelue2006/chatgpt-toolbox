import { tr } from '../../core/i18n.ts';
import type { SendState } from '../../site/sending.ts';
import type { TurnObservation } from '../../site/turn-requests.ts';

export interface QueueItem {
  readonly id: number;
  text: string;
}

interface Attempt {
  readonly item: QueueItem;
  readonly originalKind: 'send' | 'steer';
  kind: 'send' | 'steer';
  readonly previousTurn: string | null;
  readonly previousUser: string | null;
  clicked: boolean;
  detached: boolean;
  requestId: string | null;
  messageId: string | null;
  accepted: boolean;
  problem: string;
}

/** 工具结果、历史编辑、继续和重新生成都可能经过 conversation，但没有提交页底这条草稿。 */
export function composerSubmission(event: TurnObservation): boolean {
  return (
    !event.internalContinuation &&
    (!event.origin || event.origin === 'composer') &&
    (event.kind === 'steer' ||
      (event.kind === 'send' && (!event.operation || event.operation === 'next')))
  );
}

/** 点击只代表请求官网提交。收到本次用户请求及官网回执后才移除队首。 */
export class ConversationQueue {
  readonly items: QueueItem[] = [];
  anchor: string | null = null;
  private pauseReason = '';
  editing: { id: number; text: string } | null = null;
  attempt: Attempt | null = null;
  private nextId = 1;

  // 当前请求存疑和暂停后续消息互相独立。迟到的成功回执不能撤销用户的暂停。
  get paused(): string {
    return this.attempt?.problem || this.pauseReason;
  }

  set paused(reason: string) {
    this.pauseReason = reason;
  }

  pause(reason: string): void {
    this.pauseReason ||= reason;
  }

  pendingStatus(): string {
    if (this.paused || !this.attempt) return this.paused;
    if (!this.attempt.clicked) return tr('准备发送');
    return this.attempt.requestId
      ? tr('等待发送回执')
      : tr('队首已填入，可用官网发送按钮或快捷键提交');
  }

  add(text: string, anchor: string | null): void {
    if (!this.items.length) {
      this.anchor = anchor;
      this.paused = '';
    }
    this.items.push({ id: this.nextId++, text });
  }

  startEdit(id: number): void {
    const item = this.items.find((row) => row.id === id);
    if (!item || this.attempt || this.editing) return;
    this.editing = { id, text: item.text };
  }

  finishEdit(save: boolean): void {
    const edit = this.editing;
    if (!edit || (save && !edit.text.trim())) return;
    const item = this.items.find((row) => row.id === edit.id);
    if (item && save) item.text = edit.text;
    this.editing = null;
  }

  move(id: number, step: -1 | 1): boolean {
    const index = this.items.findIndex((item) => item.id === id);
    const target = index + step;
    const first = this.attempt ? 1 : 0;
    if (this.editing || index < first || target < first || target >= this.items.length)
      return false;
    const item = this.items[index]!;
    this.items[index] = this.items[target]!;
    this.items[target] = item;
    return true;
  }

  remove(id: number): boolean {
    const index = this.items.findIndex((item) => item.id === id);
    if (index < 0 || this.attempt?.item.id === id || this.editing?.id === id) return false;
    this.items.splice(index, 1);
    if (!this.items.length) this.paused = '';
    return true;
  }

  begin(
    kind: 'send' | 'steer',
    previousTurn: string | null,
    previousUser: string | null = null,
  ): QueueItem | null {
    const item = this.items[0];
    if (!item || this.attempt || this.editing || this.paused) return null;
    this.attempt = {
      item,
      originalKind: kind,
      kind,
      previousTurn,
      previousUser,
      clicked: false,
      detached: false,
      requestId: null,
      messageId: null,
      accepted: false,
      problem: '',
    };
    return item;
  }

  cancelPreparation(reason: string): void {
    if (this.attempt?.clicked) return;
    this.attempt = null;
    if (!this.paused) this.paused = reason;
  }

  /** 收到本地核验明确拒绝时才撤销已点击状态。已经派发的请求仍等官网回执。 */
  private canClaim(event: TurnObservation): boolean {
    const attempt = this.attempt;
    return (
      !!attempt?.clicked &&
      !attempt.detached &&
      !attempt.requestId &&
      (event.kind === attempt.kind || event.kind === attempt.originalKind) &&
      composerSubmission(event) &&
      (event.messageId
        ? event.messageId !== attempt.previousUser && event.messageId !== attempt.previousTurn
        : event.origin === 'composer' || event.kind === 'steer')
    );
  }

  blocked(event: TurnObservation, reason: string): void {
    if (!this.canClaim(event)) return;
    this.attempt = null;
    this.paused = reason;
  }

  observe(event: TurnObservation): void {
    const attempt = this.attempt;
    if (!attempt?.clicked) return;
    if (event.phase === 'dispatch' && this.canClaim(event)) {
      attempt.kind = event.kind === 'steer' ? 'steer' : 'send';
      attempt.requestId = event.requestId;
      attempt.messageId = event.messageId;
    }
    if (event.requestId !== attempt.requestId) return;
    if (event.messageId) attempt.messageId = event.messageId;
    if (event.phase === 'response') {
      const status = event.httpStatus ?? 0;
      if (status >= 200 && status < 300) attempt.accepted = true;
      else attempt.problem = tr('官网未接受这条消息，请核对。');
    }
    if (event.phase === 'network-error' || event.phase === 'stream-error') {
      attempt.problem = tr('连接中断，请核对是否已发出。');
    }
  }

  /** 内容相同的连续消息也可入队。只有新出现的轮次或这次 Steer 的明确回执才能消费队首。 */
  acknowledge(state: SendState): boolean {
    const attempt = this.attempt;
    if (!attempt?.accepted || !attempt.requestId || !attempt.clicked) return false;
    const idMatch =
      !!attempt.messageId &&
      (attempt.messageId === state.userId || attempt.messageId === state.turnKey);
    const freshText =
      !!state.turnKey &&
      state.turnKey !== attempt.previousTurn &&
      state.userText?.replace(/\r\n/gu, '\n') === attempt.item.text.replace(/\r\n/gu, '\n');
    if (attempt.kind === 'steer') {
      if (!attempt.messageId || (!idMatch && state.turnKey !== attempt.previousTurn)) return false;
    } else if (
      !state.turnKey ||
      state.turnKey === attempt.previousTurn ||
      !(idMatch || freshText) ||
      (attempt.messageId && state.userId && !idMatch)
    )
      return false;
    if (this.items[0] !== attempt.item) return false;
    this.items.shift();
    this.attempt = null;
    this.anchor = state.turnKey;
    if (!this.items.length) this.paused = '';
    return true;
  }

  /** 用户看过原生对话后显式解锁。选择“仍待发送”只恢复编辑，不产生新的网络请求。 */
  resolveUncertain(delivered: boolean): void {
    if (!this.attempt?.clicked) return;
    if (delivered && this.items[0] === this.attempt.item) {
      this.items.shift();
      this.anchor = null;
    }
    this.attempt = null;
    this.paused = this.items.length ? tr('已核对，请手动继续。') : '';
  }
}
