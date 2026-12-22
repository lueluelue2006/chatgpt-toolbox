import { locale, tr } from '../core/i18n.ts';
import { element } from './dom.ts';
import type { LogEntry, PanelApi } from './model.ts';

const clock = new Intl.DateTimeFormat(locale(), {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function recordRow(doc: Document, entry: LogEntry, names: Map<string, string>): HTMLElement {
  const row = element(doc, 'li', '', 'record');
  const isError = entry.kind === 'error';
  const status = isError
    ? tr('错误')
    : entry.ok === null
      ? tr('待观察')
      : entry.ok
        ? tr('正常')
        : tr('异常');
  const badge = element(doc, 'span', status, 'record-status');
  badge.dataset.tone = isError || entry.ok === false ? 'bad' : entry.ok === true ? 'good' : 'idle';
  const area = names.get(entry.feature) ?? entry.feature;
  const name = element(doc, 'strong', area ? area + ' · ' + entry.area : entry.area);
  const date = new Date(entry.time);
  const time = element(doc, 'time', clock.format(date));
  time.dateTime = date.toISOString();
  row.append(badge, name, time, element(doc, 'p', entry.message));
  return row;
}

function fill(
  doc: Document,
  list: HTMLElement,
  records: readonly LogEntry[],
  names: Map<string, string>,
  emptyText: string,
): void {
  const items = records.map((entry) => recordRow(doc, entry, names));
  list.replaceChildren(...(items.length ? items : [element(doc, 'li', emptyText, 'empty')]));
}

export function diagnosticView(doc: Document, api: PanelApi, parent: HTMLElement): () => void {
  const latest = element(doc, 'ul', '', 'records');
  const errors = element(doc, 'ul', '', 'records');
  const details = element(doc, 'details');
  const summary = element(doc, 'summary', tr('检查历史'));
  const history = element(doc, 'ol', '', 'records');
  details.append(summary, history);
  parent.append(
    element(doc, 'h2', tr('官网体检')),
    latest,
    details,
    element(doc, 'h2', tr('最近错误')),
    errors,
  );
  return () => {
    const names = new Map(api.features().map(({ id, name }) => [id, name]));
    const log = api.log();
    const checks = log.filter((entry) => entry.kind === 'diagnosis');
    // 历史条数有限。某项检查的最近状态可能早已离开历史，须单独向宿主读取。
    fill(doc, latest, api.diagnostics(), names, tr('尚未收到官网检查结果。'));
    fill(
      doc,
      errors,
      log.filter((entry) => entry.kind === 'error'),
      names,
      tr('本页尚无错误。'),
    );
    fill(doc, history, checks, names, tr('尚无检查历史。'));
    summary.textContent = tr('查看检查历史（{0}）', checks.length);
    details.hidden = checks.length === 0;
  };
}
