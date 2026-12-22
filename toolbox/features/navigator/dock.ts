import { tr } from '../../core/i18n.ts';
import { icon } from '../../core/icon.ts';
import type { WindowedList } from './list.ts';

const BACK = 'M9 6 4.5 10.5 9 15M5 10.5h9a5 5 0 0 1 0 10h-3';
const BACK_LABEL = tr('回到刚才读到的位置');
const MINUS = 'M6 12h12';
const RELOAD = 'M19 12a7 7 0 1 1-2.05-4.95L19 9.1M19 4.5v4.6h-4.6';
const SEARCH = 'M15.5 15.5 20 20M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z';

function action(doc: Document, face: string | SVGElement, label: string, run: () => void) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.append(face);
  button.title = label;
  button.setAttribute('aria-label', label);
  button.onclick = run;
  return button;
}

export function navigationDock(doc: Document, toggle: () => void, back: () => void) {
  const handle = doc.createElement('div');
  handle.className = 'nav-handle';
  const dock = action(doc, '≡', tr('轮次导航'), toggle);
  dock.className = 'dock';
  dock.title = tr('点击展开；Esc 收起');
  dock.setAttribute('aria-expanded', 'false');
  const map = doc.createElement('span');
  map.className = 'dock-map';
  dock.append(map);
  const returnButton = action(doc, tr('返回'), BACK_LABEL, back);
  returnButton.hidden = true;
  handle.append(dock, returnButton);
  return { handle, dock, returnButton };
}
export function navigationHeader(
  doc: Document,
  hide: () => void,
  scan: () => void,
  find: () => void,
) {
  const header = doc.createElement('header'),
    title = doc.createElement('h2');
  title.textContent = tr('上下文导航');
  const reload = action(doc, icon(doc, RELOAD), tr('载入完整目录'), scan);
  header.append(
    title,
    action(doc, icon(doc, MINUS), tr('收起上下文导航'), hide),
    reload,
    action(doc, icon(doc, SEARCH), tr('筛选条目'), find),
  );
  return { header, reload };
}
/** “返回”始终占着位置，不能用时变灰。它要是临时冒出来，会把列表往下推，再点同一处就点错了。 */
export function navigationFooter(doc: Document, list: WindowedList, back: () => void) {
  const footer = doc.createElement('footer');
  const returning = action(doc, icon(doc, BACK), BACK_LABEL, back);
  footer.append(returning);
  for (const [glyph, label, where] of [
    ['⤒', tr('跳到第一项'), 'first'],
    ['↑', tr('上一项'), 'previous'],
    ['↓', tr('下一项'), 'next'],
    ['⤓', tr('跳到最后一项'), 'last'],
  ] as const) {
    footer.append(action(doc, glyph, label, () => list.jump(where)));
  }
  return { footer, returning };
}
