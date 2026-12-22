import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import type { SendState } from '../../site/sending.ts';
import { plainDraft } from '../../site/sending/draft.ts';
import { editingOutsideComposer } from './queue-input.ts';
import type { Session } from './sessions.ts';

export interface Delivery {
  status: string;
  // 只有确认本轮已完成才能自动发送。核对不充分时允许用户看过对话后主动发送。
  action: 'wait' | 'review' | 'ready';
}

export function delivery(
  ctx: FeatureContext,
  { queue, run }: Session,
  state: SendState,
  confirming: boolean,
): Delivery {
  const wait = (status: string): Delivery => ({ status, action: 'wait' });
  if (queue.attempt) return wait(queue.pendingStatus());
  if (queue.editing) return wait(tr('编辑中，已暂缓发送'));
  if (!ctx.settings.get('sending.queueEnabled', true)) return wait(tr('排队功能已关闭'));
  if (state.failed || run.stopped) queue.pause(tr('回复已停止，请核对后发送'));
  if (state.busy) return wait(queue.paused || tr('回复后发送'));

  const { doc } = ctx;
  if (plainDraft(doc) !== '') return wait(queue.paused || tr('等待输入框清空'));
  if (
    editingOutsideComposer(doc) ||
    confirming ||
    doc.querySelector('dialog[open],[aria-modal="true"]')
  )
    return wait(queue.paused || tr('等待操作完成'));
  if (queue.anchor && state.turnKey && queue.anchor !== state.turnKey)
    return wait(tr('等待回到原来的对话分支'));
  if (queue.paused)
    return run.canRelease(queue.anchor, state)
      ? wait(queue.paused)
      : { status: queue.paused, action: 'review' };
  if (!run.canRelease(queue.anchor, state)) {
    if (run.failed) return { status: tr('连接中断，等待续传'), action: 'review' };
    if (state.complete && (!run.requestId || run.ended))
      return { status: tr('请核对上条回复'), action: 'review' };
    return wait(tr('回复后发送'));
  }
  ctx.diagnose(
    tr('回复完成'),
    true,
    run.requestId
      ? tr('本轮原生状态与传输终点一致。')
      : tr('官网已提交同一末轮的最终答复，输入框已空闲。'),
  );
  return { status: tr('准备发送'), action: 'ready' };
}
