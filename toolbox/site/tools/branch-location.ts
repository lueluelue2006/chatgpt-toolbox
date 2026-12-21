import { turns, turnKey } from '../page.ts';
import { firstCommittedProps } from '../react.ts';
import { readingScroller } from '../navigation.ts';
import { object } from '../turn-metadata.ts';
import { matchingReply, type BranchPoint } from './branch-menu.ts';

/** 只在新的分支标签里定位。先使用来源回复在滚动区的比例，长对话再用官网虚拟列表的行序缩小范围。 */
export function branchLocator(doc: Document, point: BranchPoint, historyLoaded: () => void) {
  let lastRange = '';
  let low = 0;
  let high = 1;
  let initialized = false;
  const seenHistory = new Set<string>();
  return () => {
    const mounted = turns(doc);
    if (!mounted.length) return null;
    const match = mounted.find((turn) => turnKey(turn) === point.turn);
    if (match) return matchingReply(match, point);
    const host = readingScroller(doc, mounted[0]);
    const span = host.scrollHeight - host.clientHeight;
    if (span <= 0) return null;
    const scroll = (fraction: number) => {
      const win = doc.defaultView!;
      const top = span * fraction;
      const deltaY = top - host.scrollTop;
      if (Math.abs(deltaY) < 1) return;
      // 官网跟随最新回复时会立刻撤回单独的 scrollTo。先让目标标签的时间线接收滚动方向，再定位。
      host.dispatchEvent(new win.WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
      doc.dispatchEvent(new win.Event('cgt:navigate-reading'));
      host.scrollTo({ top, behavior: 'instant' });
    };
    if (!initialized) {
      initialized = true;
      scroll(point.fraction);
      return null;
    }
    const props = firstCommittedProps(
      mounted[0]!,
      (p) => Array.isArray(p.rows) && typeof p.onTurnLayoutReady === 'function',
    );
    if (!Array.isArray(props?.rows)) return null;
    const keys = props.rows.map((row) => object(row)?.turnKey);
    const oldest = keys[0];
    if (typeof oldest === 'string' && !seenHistory.has(oldest)) {
      seenHistory.add(oldest);
      historyLoaded();
    }
    const first = keys.indexOf(turnKey(mounted[0]!));
    const last = keys.indexOf(turnKey(mounted[mounted.length - 1]!));
    const target = keys.indexOf(point.turn);
    const range = [first, last, keys.length, span, Math.round(host.scrollTop)].join('/');
    if (first < 0 || last < first || range === lastRange) return null;
    lastRange = range;
    if (target === -1) {
      // 官网可能尚未载入早期历史。在列表顶部等待官网补齐，始终按消息标识确认最终目标。
      low = 0;
      high = 1;
      scroll(0);
    } else if (target < first || target > last) {
      const here = host.scrollTop / span;
      if (target < first) high = here;
      else low = here;
      scroll((low + high) / 2);
    }
    return null;
  };
}
