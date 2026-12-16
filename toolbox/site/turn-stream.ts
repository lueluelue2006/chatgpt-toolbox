import { promptsInMessage } from './images/prompt-source.ts';
import { machineId, object } from './turn-metadata.ts';

/** 只保留 SSE 的控制状态和生图提示词。长图片数据和文字增量不进入事件、存储或日志。 */
export class TurnStreamBoundary {
  terminal = false;
  failed = false;
  finalAssistant = false;
  transportDone = false;
  private messageStreamComplete = false;
  conversationId: string | null = null;
  /** 本轮生成的图片文件编号和对应的提示词。 */
  readonly imagePrompts: [file: string, prompt: string][] = [];
  private frames = 0;
  private line = '';
  private data = '';
  private skip = false;
  private nonemptyLine = false;
  private previousCR = false;

  get cleanStream(): boolean {
    return this.frames > 0 && !this.failed && !this.nonemptyLine && !this.data && !this.skip;
  }

  /** 官网在完整的 message_stream_complete、[DONE] 后主动取消 fetch。此时浏览器抛出的
   * AbortError 是正常收尾。一段文字完成、单独的 [DONE] 或截断的帧均不满足此条件。 */
  get protocolComplete(): boolean {
    return this.cleanStream && this.transportDone && (this.messageStreamComplete || this.terminal);
  }

  push(text: string): void {
    let start = 0;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (this.previousCR && ch === '\n') {
        this.previousCR = false;
        start = i + 1;
        continue;
      }
      this.previousCR = ch === '\r';
      if (ch !== '\r' && ch !== '\n') continue;
      this.append(text.slice(start, i));
      this.endLine();
      start = i + 1;
    }
    this.append(text.slice(start));
  }

  private append(fragment: string): void {
    if (!fragment) return;
    this.nonemptyLine = true;
    if (this.skip) return;
    if (this.line.length + this.data.length + fragment.length > 48_000) {
      this.skip = true;
      this.line = '';
      this.data = '';
      return;
    }
    this.line += fragment;
  }

  private endLine(): void {
    if (this.skip) {
      // 超长帧连同它后续所有 data 行一起跳过，直到空行才允许下一帧参与完成判断。
      this.skip = this.nonemptyLine;
      this.nonemptyLine = false;
      this.line = '';
      this.data = '';
      return;
    }
    if (this.line === '') {
      this.commit();
      this.data = '';
    } else if (this.line.startsWith('data:')) {
      this.data += (this.data ? '\n' : '') + this.line.slice(5).trimStart();
    }
    this.line = '';
    this.nonemptyLine = false;
  }

  private commit(): void {
    const raw = this.data;
    if (raw) this.frames += 1;
    if (raw === '[DONE]') {
      this.transportDone = true;
      return;
    }
    if (
      !raw ||
      (!this.messageStreamComplete &&
        !/conversation_id|"status"|turn_complete|turn_state|message_stream_complete|response\.completed|"error"/.test(
          raw,
        ))
    )
      return;
    let value;
    try {
      value = object(JSON.parse(raw) as unknown);
    } catch {
      // 未完整的 SSE 帧不能作为完成证据。
      return;
    }
    if (!value) return;
    this.conversationId = machineId(value.conversation_id) ?? this.conversationId;
    if (value.error) this.failed = true;
    if (value.type === 'message_stream_complete') {
      this.messageStreamComplete = true;
      this.transportDone = false;
    } else if (
      this.messageStreamComplete &&
      value.type !== 'conversation_detail_metadata' &&
      value.type !== 'server_ste_metadata'
    ) {
      // 结束标记之后若又产生消息或增量补丁，它属于新的一段。旧标记只能与自己的 [DONE] 配对。
      this.messageStreamComplete = false;
    }
    // 长回答会交替输出正文、思考和工具结果。单条 assistant 或工具消息结束可能只是分段。
    // 只把整轮结束作为强证据；纯图片或未来的新格式仍可由属于本轮的官网 DOM 结束状态确认。
    const message = object(value.message);
    this.imagePrompts.push(...promptsInMessage(object(value.v)?.message ?? message));
    const role = object(message?.author)?.role;
    if (message?.status === 'in_progress' || value.turn_state === 'in_progress') {
      this.terminal = false;
      this.messageStreamComplete = false;
      this.transportDone = false;
      this.finalAssistant = false;
    }
    if (role === 'assistant' || role === 'tool') {
      this.finalAssistant =
        role === 'assistant' &&
        message?.channel === 'final' &&
        message.status === 'finished_successfully';
    }
    if (
      value.type === 'turn_complete' ||
      value.type === 'response.completed' ||
      value.turn_state === 'complete'
    ) {
      this.terminal = true;
    }
  }
}
