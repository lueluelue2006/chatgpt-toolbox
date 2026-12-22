import { tr } from '../../core/i18n.ts';
import { composer } from '../../site/page.ts';
import css from './timer.css';
import type { TimedReply } from './reply-ledger.ts';
import { elapsed, imageProgress } from './timer-state.ts';

export function duration(ms: number | null): string {
  if (ms === null) return '—';
  const value = Math.max(0, ms);
  if (value < 1000) return Math.round(value) + 'ms';
  if (value < 60000) return (value / 1000).toFixed(1) + 's';
  return Math.floor(value / 60000) + 'm ' + Math.floor((value % 60000) / 1000) + 's';
}

const PHASES = [tr('准备'), tr('思考'), tr('输出')];

/** 输入框下方的一行读数。阶段和完整说明在悬停提示里，断线等需要注意的状态直接显示。 */
export function makeTimerView(doc: Document) {
  const host = doc.createElement('div');
  host.dataset.cgtReadingTools = '';
  host.dataset.toolboxUi = 'timer';
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = css;
  const line = doc.createElement('output');
  line.setAttribute('aria-label', tr('本轮响应计时'));
  // 数字每 250ms 变化，读屏不应逐次播报。
  line.setAttribute('aria-live', 'off');
  root.append(style, line);
  function cell(className: string, name = '') {
    const span = doc.createElement('span');
    span.className = className;
    const label = doc.createElement('span');
    label.className = 'name';
    label.textContent = name;
    const value = doc.createElement('b');
    span.append(label, value);
    line.append(span);
    return (text: string | null) => {
      span.hidden = text === null;
      if (text !== null && value.textContent !== text) value.textContent = text;
    };
  }
  const waiting = cell('waiting');
  const image = cell('image');
  const phases = PHASES.map((name) => cell('phase', name));
  const total = cell('total', tr('总计'));

  /** 官网重建输入框或切换对话后，计时跟到当前的输入框下面。 */
  function attach(): void {
    const column = composer(doc)?.parentElement;
    if (!column) host.remove();
    else if (host.parentElement !== column) column.append(host);
  }
  function update(reply: TimedReply | null, now: number): void {
    if (!reply) {
      host.remove();
      return;
    }
    attach();
    const t = reply.timing;
    const origin = t.submittedAt ?? t.sentAt;
    const since = (at: number | null) => duration(at === null ? null : at - origin);
    const stage = t.ended
      ? ({ complete: tr('已完成'), stopped: tr('已停止'), rejected: tr('发送未成功') } as const)[
          t.ended.reason
        ]
      : (t.waiting?.reason ?? reply.stage);
    const values = [since(t.submittedAt && t.sentAt), since(t.thinkingAt), since(t.outputAt)];
    waiting(!t.ended && t.waiting ? t.waiting.reason : null);
    image(imageProgress(t));
    values.forEach((value, i) => phases[i]!(value));
    total(duration(elapsed(t, now)));
    const title = tr(
      '{0}\n从按下发送算起：发出请求 {1}，开始思考 {2}，开始输出 {3}',
      stage,
      values[0],
      values[1],
      values[2],
    );
    if (line.title !== title) line.title = title;
  }
  return { host, update };
}
