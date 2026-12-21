import type { SendState } from '../../site/sending.ts';
import type { TurnObservation } from '../../site/turn-requests.ts';
import { isTurnCompleteEvidence } from '../../site/sending/completion.ts';

/** 网络连接结束和一轮回复结束是两种事实。仅当官网终态与同一可见轮次对上才放行。 */
export class Generation {
  requestId: string | null = null;
  conversation: string | null = null;
  message: string | null = null;
  turn: string | null = null;
  /** 这一轮请求实际使用的模型和强度，未经本页发起时为 null。 */
  running: { model: string; effort: string | null } | null = null;
  finished = false;
  ended = false;
  cleanStream = false;
  finalAssistant = false;
  stopped = false;
  failed = false;
  private before: string | null = null;
  private resumeId: string | null = null;
  private waitingForNativeTurn = false;

  observe(event: TurnObservation, state?: SendState): void {
    if (event.kind === 'send' && event.phase === 'dispatch' && !event.internalContinuation) {
      this.requestId = event.requestId;
      this.conversation = event.conversationId;
      this.message = event.messageId;
      this.running = event.model ? { model: event.model, effort: event.effort } : null;
      this.turn = null;
      this.before = state?.turnKey ?? null;
      this.waitingForNativeTurn = false;
      this.resumeId = null;
      this.finished = false;
      this.ended = false;
      this.cleanStream = false;
      this.finalAssistant = false;
      this.stopped = false;
      this.failed = false;
    }
    if (event.kind === 'stop' && event.phase === 'dispatch') {
      this.stopped = true;
      return;
    }
    if (!this.requestId) return;
    if (event.kind === 'resume' && event.phase === 'dispatch') {
      const matches =
        (this.conversation && this.conversation === event.conversationId) ||
        (this.message && this.message === event.messageId);
      if (matches) {
        this.resumeId = event.requestId;
        this.failed = false;
        this.ended = false;
        this.finished = false;
        this.cleanStream = false;
        this.finalAssistant = false;
      }
    }
    // 官网可以先接上续传，再通知旧连接断开。只有接管本轮的最新连接能改变队列等待状态。
    if (event.requestId !== (this.resumeId ?? this.requestId)) return;
    if (event.conversationId) this.conversation = event.conversationId;
    if (event.messageId && !this.message) this.message = event.messageId;
    if (
      event.phase === 'network-error' ||
      event.phase === 'stream-error' ||
      (event.phase === 'response' && (event.httpStatus ?? 500) >= 400)
    ) {
      this.failed = true;
      this.finished = false;
    }
    if (event.phase === 'stream-end') {
      this.ended = true;
      this.finished = event.terminal;
      this.cleanStream = event.cleanStream === true;
      this.finalAssistant = event.finalAssistant === true;
      this.failed = false;
    }
    if (state) this.sample(state);
  }

  /** 用户能在生成中途打开对话或启用队列。没有原请求时先认领官网正在回答的末轮；
   * 新提问还在提交、旧答案仍挂在屏上时，记下旧键，只接受随后出现的新轮次。 */
  anchorForQueue(state: SendState): string | null {
    if (this.requestId) return this.ended ? state.turnKey : this.turn;
    this.waitingForNativeTurn = true;
    this.before = state.turnKey;
    this.turn = null;
    this.sample(state);
    return this.turn;
  }

  sample(state: SendState): void {
    if (this.turn || !state.turnKey) return;
    if (!this.requestId) {
      if (
        this.waitingForNativeTurn &&
        (state.nativeReply === 'responding' ||
          (state.nativeReply === 'complete' && state.turnKey !== this.before))
      )
        this.turn = state.turnKey;
      return;
    }
    const idMatch = this.message === state.userId || this.message === state.turnKey;
    if (this.message && state.userId && !idMatch) return;
    if ((this.message && idMatch) || (state.turnKey !== this.before && state.busy))
      this.turn = state.turnKey;
  }

  canRelease(anchor: string | null, state: SendState): boolean {
    if (!anchor || anchor !== this.turn) return false;
    if (!this.requestId) {
      return (
        this.waitingForNativeTurn &&
        anchor === state.turnKey &&
        state.nativeReply === 'complete' &&
        state.complete &&
        !state.busy &&
        !state.failed &&
        !this.failed &&
        !this.stopped
      );
    }
    // 工具续传可能占用单独的连接。原连接干净结束后，官网自己提交的同轮最终答案也能确认收尾。
    return isTurnCompleteEvidence(anchor, state, {
      ended: this.ended,
      terminal: this.finished,
      cleanStream: this.cleanStream,
      finalAssistant: this.finalAssistant || state.nativeReply === 'complete',
      failed: this.failed,
      stopped: this.stopped,
    });
  }

  /** 生成图可能没有普通文字和明显的初段气泡。明确完成的当前末轮优先，残留的流不会吞下一次发送键。 */
  activeForInput(state: SendState): boolean {
    if (state.busy) return true;
    if (!this.requestId || this.stopped || this.failed || this.ended) return false;
    return !(state.complete && state.turnKey && state.turnKey === this.turn);
  }
}
