interface TimelineEvidence {
  turnKey: string | null;
  complete: boolean;
  busy: boolean;
  failed: boolean;
  imageReady?: boolean;
}

interface TransportEvidence {
  ended: boolean;
  terminal: boolean;
  cleanStream?: boolean;
  finalAssistant?: boolean;
  failed: boolean;
  stopped: boolean;
}

/**
 * 分隔线、首段正文和中途恢复的思考都发生在同一轮。计时和队列共用这个判断，
 * 因此关闭其中任何一项都不改变另一项的终点。纯图可能没有最终文字消息，
 * 需要同轮已解码的生成图、干净 EOF 和官网明确完成状态同时成立。
 * 部分发送格式只有 final-channel 消息完成，须同时证明它是结束前最后一次活动。
 */
export function isTurnCompleteEvidence(
  expectedTurn: string | null,
  view: TimelineEvidence,
  stream: TransportEvidence,
): boolean {
  return (
    !!expectedTurn &&
    expectedTurn === view.turnKey &&
    view.complete &&
    !view.busy &&
    !view.failed &&
    stream.ended &&
    !stream.failed &&
    !stream.stopped &&
    (stream.terminal ||
      (stream.cleanStream === true && (view.imageReady === true || stream.finalAssistant === true)))
  );
}
