import { tr } from '../../core/i18n.ts';
import type { VisiblePhase } from '../../site/reading.ts';

/** 这些时间点来自本页观察。停在旧回复上或从中途打开页面都无法补算先前的阶段。 */
export interface ReplyTiming {
  readonly sentAt: number;
  /** 用户按下发送的时刻。续传或从别处发起的回复没有这个手势。 */
  readonly submittedAt: number | null;
  thinkingAt: number | null;
  outputAt: number | null;
  /** 正在生成图片时为官网显示的百分比，还没给出数字时是 null。没在生图则整个为 null。 */
  image: { percent: number | null } | null;
  lastActivityAt: number;
  waiting: { since: number; reason: string } | null;
  ended: { at: number; reason: 'complete' | 'stopped' | 'rejected' } | null;
}

export function startTiming(sentAt: number, submittedAt: number | null): ReplyTiming {
  return {
    sentAt,
    submittedAt: submittedAt !== null && submittedAt <= sentAt ? submittedAt : null,
    thinkingAt: null,
    outputAt: null,
    image: null,
    lastActivityAt: sentAt,
    waiting: null,
    ended: null,
  };
}

/** 重连只恢复刷新。起点永远是这次原生发送，因此离线等待也计入最终耗时。 */
export function noteActivity(timing: ReplyTiming, at: number): void {
  if (timing.ended) return;
  timing.lastActivityAt = Math.max(timing.lastActivityAt, at);
  timing.waiting = null;
}

export function observeVisiblePhase(timing: ReplyTiming, phase: VisiblePhase, at: number): void {
  if (timing.ended) return;
  if (phase.thinking) timing.thinkingAt ??= at;
  if (phase.output || phase.imageReady) timing.outputAt ??= at;
  timing.image = phase.imagePending ? { percent: phase.imagePercent } : null;
}

/** 相同的“仍然断线”信号不会让暂停的计时器向前跳。 */
export function pauseTiming(timing: ReplyTiming, at: number, reason: string): void {
  if (timing.ended) return;
  timing.waiting ??= { since: at, reason };
  timing.waiting.reason = reason;
}

export function endTiming(
  timing: ReplyTiming,
  at: number,
  reason: NonNullable<ReplyTiming['ended']>['reason'],
): void {
  if (timing.ended) return;
  timing.waiting = null;
  timing.image = null;
  timing.ended = { at: Math.max(timing.sentAt, at), reason };
}

export function elapsed(timing: ReplyTiming, at: number): number {
  return Math.max(
    0,
    (timing.ended?.at ?? timing.waiting?.since ?? at) - (timing.submittedAt ?? timing.sentAt),
  );
}

export function imageProgress({ image }: ReplyTiming): string | null {
  if (!image) return null;
  return image.percent === null ? tr('生图中') : tr('生图 {0}%', image.percent);
}
