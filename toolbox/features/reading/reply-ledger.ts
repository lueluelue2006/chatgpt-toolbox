import { tr } from '../../core/i18n.ts';
import type { ReadingFrame } from '../../site/reading.ts';
import { isTurnCompleteEvidence } from '../../site/sending/completion.ts';
import type { TurnObservation } from '../../site/turn-metadata.ts';
import {
  endTiming,
  noteActivity,
  observeVisiblePhase,
  pauseTiming,
  startTiming,
  type ReplyTiming,
} from './timer-state.ts';

export type ClockFrame = Omit<ReadingFrame, 'turn' | 'userText'>;

export interface TimedReply {
  readonly requestId: string;
  readonly messageId: string | null;
  readonly previousTurn: string | null;
  readonly originConversation: string | null;
  readonly timing: ReplyTiming;
  conversation: string | null;
  turnKey: string | null;
  /** 官网可能让同一轮多次从输出回到思考。当前阶段与第一次观察到的时间分别记录。 */
  stage: string;
  fingerprint: string;
  streamSource: string;
  stream: {
    ended: boolean;
    failed: boolean;
    stopped: boolean;
    terminal: boolean;
    cleanStream?: boolean;
    finalAssistant?: boolean;
  };
}

const LIMIT = 32;
/** 附件上传会推迟真正的请求。超过这个时间的旧手势不再算作这次发送。 */
const SUBMIT_WINDOW = 60_000;

/**
 * 每次原生派发保留一条记录。页面切换只改变展示的记录，迟到的网络回执按 requestId 回到它原属的轮次。
 * 旧回复的 complete 仍在 DOM 时，只有匹配新用户消息或观察到新的 turnKey 才开始计入页面阶段。
 */
export class ReplyLedger {
  private readonly replies: TimedReply[] = [];
  private readonly requests = new Map<string, TimedReply>();
  private submittedAt: number | null = null;

  get hasReplies(): boolean {
    return this.replies.length > 0;
  }

  current(view: ClockFrame): TimedReply | null {
    return (
      this.replies.findLast((r) => {
        if (r.conversation && view.conversation) return r.conversation === view.conversation;
        if (r.turnKey && r.turnKey === view.turnKey) return true;
        if (r.messageId && r.messageId === view.userId) return true;
        // 临时聊天可以已分配服务器会话 ID，却一直没有 /c/ 地址。认出本轮后只跟随该轮，
        // 以后从历史聊天回到空首页时也就不会显示上一次临时聊天的旧时钟。
        return !view.conversation && !r.originConversation && !r.turnKey && !r.timing.ended;
      }) ?? null
    );
  }

  /** 用户或队列触发了输入框的发送。之后的请求从这一刻算起，准备时间也能如实显示。 */
  submitted(at: number): void {
    this.submittedAt = at;
  }

  observeRequest(event: TurnObservation, view: ClockFrame): void {
    // 官网在输入过程中就会发 prepare，它不代表用户已经按下发送。
    if (event.kind === 'prepare') return;
    if (event.kind === 'send' && event.phase === 'dispatch') {
      this.start(event, view);
      return;
    }
    let reply = this.requests.get(event.requestId);
    if (!reply && event.phase === 'dispatch' && event.kind !== 'send') {
      reply = this.related(event, view);
      if (reply) {
        this.requests.set(event.requestId, reply);
        if (event.kind === 'resume') this.useStream(reply, event.requestId);
      }
    }
    if (!reply || reply.timing.ended) return;
    if (reply.conversation && event.conversationId && reply.conversation !== event.conversationId)
      return;
    reply.conversation ??= event.conversationId;
    this.advanceTransport(reply, event);
  }

  private start(event: TurnObservation, view: ClockFrame): void {
    if (this.requests.has(event.requestId)) return;
    const duplicate = this.replies.findLast(
      (r) =>
        !!event.messageId &&
        event.messageId === r.messageId &&
        !r.timing.ended &&
        (!event.conversationId || r.conversation === event.conversationId),
    );
    if (duplicate) {
      this.requests.set(event.requestId, duplicate);
      if (duplicate.stream.failed || duplicate.stream.ended)
        this.useStream(duplicate, event.requestId);
      return;
    }
    const submittedAt =
      this.submittedAt !== null && event.dispatchedAt - this.submittedAt < SUBMIT_WINDOW
        ? this.submittedAt
        : null;
    this.submittedAt = null;
    const reply: TimedReply = {
      requestId: event.requestId,
      messageId: event.messageId,
      conversation: event.conversationId ?? view.conversation,
      previousTurn: view.turnKey,
      originConversation: view.conversation,
      turnKey: null,
      timing: startTiming(event.dispatchedAt, submittedAt),
      stage: tr('等待'),
      fingerprint: '',
      streamSource: event.requestId,
      stream: { ended: false, failed: false, stopped: false, terminal: false },
    };
    this.replies.push(reply);
    this.requests.set(event.requestId, reply);
    // 限制长期不关闭的浏览器标签占用。清除的只是本地计时观察。
    if (this.replies.length > LIMIT) {
      const oldest = this.replies.shift();
      for (const [key, run] of this.requests) if (run === oldest) this.requests.delete(key);
    }
  }

  private related(event: TurnObservation, view: ClockFrame): TimedReply | undefined {
    const id = event.conversationId ?? view.conversation;
    return this.replies.findLast(
      (r) =>
        !r.timing.ended &&
        (id && r.conversation
          ? r.conversation === id
          : (!!event.messageId && r.messageId === event.messageId) ||
            (!!view.turnKey && r.turnKey === view.turnKey)),
    );
  }

  private useStream(reply: TimedReply, id: string): void {
    // 续传已经接手后，旧连接可能才上报断开。旧回执只对应旧连接，不能暂停已经恢复的本轮。
    reply.streamSource = id;
    reply.stream = { stopped: reply.stream.stopped, failed: false, ended: false, terminal: false };
  }

  private advanceTransport(reply: TimedReply, event: TurnObservation): void {
    const rejected = event.phase === 'response' && (event.httpStatus ?? 0) >= 400;
    if (event.kind === 'stop') {
      if (event.phase === 'response' && event.httpStatus !== null && !rejected)
        reply.stream.stopped = true;
      return;
    }
    // 原生 Steer 是当前回复的附属操作，其网络流结束仅确认插话回执。
    if (event.kind !== 'send' && event.kind !== 'resume') return;
    if (event.requestId !== reply.streamSource) return;
    if (rejected && event.kind === 'send') {
      endTiming(reply.timing, event.at, 'rejected');
      return;
    }
    if (event.phase === 'network-error' || event.phase === 'stream-error' || rejected) {
      reply.stream.failed = true;
      reply.stream.ended = false;
      reply.stream.terminal = false;
      pauseTiming(reply.timing, event.at, tr('连接中断，等待本轮继续'));
    }
    if (event.phase === 'stream-end') {
      reply.stream = {
        stopped: reply.stream.stopped,
        failed: false,
        ended: true,
        terminal: event.terminal,
        cleanStream: event.cleanStream === true,
        finalAssistant: event.finalAssistant === true,
      };
    }
  }

  observePage(view: ClockFrame, at: number, bodyChanged: boolean): TimedReply | null {
    const reply = this.current(view);
    if (!reply || reply.timing.ended || !view.turnKey) return reply;
    if (reply.turnKey === null) {
      const sameMessage = !!reply.messageId && reply.messageId === view.userId;
      if (reply.messageId && view.userId && !sameMessage) return reply;
      if (!sameMessage && view.turnKey === reply.previousTurn) return reply;
      reply.turnKey = view.turnKey;
      reply.conversation ??= view.conversation;
    }
    if (view.turnKey !== reply.turnKey) return reply;
    const fingerprint = [
      view.busy,
      view.complete,
      view.failed,
      view.thinking,
      view.output,
      view.imagePending,
      view.imageReady,
      view.imagePercent,
    ].join('/');
    if (fingerprint !== reply.fingerprint || bodyChanged) {
      noteActivity(reply.timing, at);
      reply.fingerprint = fingerprint;
    }
    observeVisiblePhase(reply.timing, view, at);
    if (view.imagePending && !view.imageReady) reply.stage = tr('生成图片');
    else if (view.thinking)
      reply.stage = reply.timing.outputAt === null ? tr('思考中') : tr('继续思考');
    else if (view.output || view.imageReady) reply.stage = tr('输出中');
    if (reply.stream.stopped && !view.busy && (view.complete || view.failed)) {
      endTiming(reply.timing, at, 'stopped');
    } else if (view.failed && !view.busy) {
      pauseTiming(reply.timing, at, tr('官网报告本轮中断'));
    } else if (isTurnCompleteEvidence(reply.turnKey, view, reply.stream)) {
      endTiming(reply.timing, at, 'complete');
    }
    return reply;
  }
}
