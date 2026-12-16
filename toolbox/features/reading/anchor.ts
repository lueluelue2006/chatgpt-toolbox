import {
  readingPart,
  readingUnitKey,
  remountedParts,
  remountedTurn,
  turnAt,
  viewportOf,
  type ReadingSurface,
  type ReadingSpeaker,
} from '../../site/reading-position.ts';
import { caretAtPoint } from '../../site/text-position.ts';
import { recoverQuote, rememberQuote, type ReadingQuote, type TextPoint } from './quote.ts';

interface Line {
  point: TextPoint;
  range: Range;
  before: string;
  after: string;
}

export interface ReadingAnchor {
  turn: HTMLElement | null;
  key: string | null;
  turnY: number;
  line: Line | null;
  lineY: number;
  quote: ReadingQuote | null;
  speaker: ReadingSpeaker;
  partIndex: number;
  partRoot: Element | null;
  scrollTop: number;
  missingSince: number | null;
  nextLookup: number;
}

function lineAt(point: TextPoint): Line | null {
  if (!point.text.length) return null;
  const offset = Math.min(point.offset, point.text.length - 1);
  const range = point.text.ownerDocument.createRange();
  range.setStart(point.text, offset);
  range.setEnd(point.text, offset + 1);
  const before = point.text.data.slice(Math.max(0, offset - 8), offset);
  const after = point.text.data.slice(offset, offset + 8);
  return { point: { text: point.text, offset }, range, before, after };
}

function currentRect(line: Line): DOMRect | null {
  const { text, offset } = line.point;
  if (
    !text.isConnected ||
    !text.data.startsWith(line.before + line.after, offset - line.before.length)
  )
    return null;
  // React 原地改整个 Text.data 时浏览器会把活 Range 折叠。字符还在就重设范围。
  if (
    line.range.startContainer !== text ||
    line.range.startOffset !== offset ||
    line.range.collapsed
  ) {
    line.range.setStart(text, offset);
    line.range.setEnd(text, offset + 1);
  }
  const rect = line.range.getBoundingClientRect();
  return rect.height > 0 ? rect : null;
}

function findVisibleLine(surface: ReadingSurface) {
  const doc = surface.host.ownerDocument;
  const bounds = viewportOf(surface.host);
  const height = bounds.bottom - bounds.top;
  let fallback: HTMLElement | null = null;
  // 左右各试一处可覆盖右对齐的用户气泡。顶部若被浮动标题遮住，下一排采样会落入正文。
  for (const inset of [Math.min(64, height * 0.14), Math.min(130, height * 0.31), height * 0.48]) {
    const y = bounds.top + inset;
    for (const fraction of [0.5, 0.38, 0.68]) {
      const x = bounds.left + (bounds.right - bounds.left) * fraction;
      const turn = turnAt(surface, doc.elementFromPoint(x, y));
      if (!turn) continue;
      fallback ??= turn;
      const caret = caretAtPoint(doc, x, y);
      if (!caret || caret.node.nodeType !== 3 || !turn.contains(caret.node)) continue;
      const line = lineAt({ text: caret.node as Text, offset: caret.offset });
      const rect = line && currentRect(line);
      if (rect && line && y >= rect.top - 8 && y <= rect.bottom + 8) {
        return { turn, line, lineY: rect.top - bounds.top };
      }
    }
  }
  return { turn: fallback, line: null, lineY: 0 };
}

export function captureAnchor(surface: ReadingSurface): ReadingAnchor {
  const { turn, line, lineY } = findVisibleLine(surface);
  const part = line && turn ? readingPart(turn, line.point.text) : null;
  return {
    turn,
    key: turn && readingUnitKey(turn),
    turnY: turn ? turn.getBoundingClientRect().top - viewportOf(surface.host).top : 0,
    line,
    lineY,
    quote: part && line ? rememberQuote(part.root, line.point) : null,
    speaker: part?.speaker ?? 'turn',
    partIndex: part?.index ?? 0,
    partRoot: part?.root ?? null,
    scrollTop: surface.host.scrollTop,
    missingSince: null,
    nextLookup: 0,
  };
}

function moveTo(host: HTMLElement, requested: number): void {
  if (Math.abs(requested - host.scrollTop) < 0.75) return;
  const maximum = Math.max(0, host.scrollHeight - host.clientHeight);
  const top = Math.min(maximum, Math.max(0, requested));
  if (Math.abs(top - host.scrollTop) >= 0.75) host.scrollTo({ top, behavior: 'instant' });
}

function pointInTurn(anchor: ReadingAnchor, turn: HTMLElement, canLookUp: boolean): DOMRect | null {
  if (
    anchor.line &&
    anchor.partRoot &&
    turn.contains(anchor.partRoot) &&
    anchor.partRoot.contains(anchor.line.point.text)
  ) {
    const rect = currentRect(anchor.line);
    if (rect) return rect;
  }
  if (canLookUp && anchor.quote) {
    // 用户要求助手原样复述时，两份文字完全相同。只能回到同一发言者的消息里找。
    for (const root of remountedParts(turn, anchor.speaker, anchor.partIndex)) {
      const point = recoverQuote(root, anchor.quote);
      if (point) {
        anchor.partRoot = root;
        anchor.line = lineAt(point);
        return anchor.line ? currentRect(anchor.line) : null;
      }
    }
  }
  return null;
}

/**
 * 日常每帧最多测当前行和滚动视口各一次。只有旧轮次或文字重挂时才重找，且限定在同一轮。
 * 虚拟列表暂时卸掉目标时，先恢复最近的 scrollTop 让它重新挂载。分支真的更换后要放下旧锚。
 */
export function holdAnchor(
  surface: ReadingSurface,
  anchor: ReadingAnchor,
  now: number,
): 'held' | 'waiting' | 'recapture' {
  const { host } = surface;
  const canLookUp = now >= anchor.nextLookup;
  // 虚拟列表也可能复用同一个 HTML 节点显示另一轮。节点仍相连并不足以证明是原消息。
  if (
    anchor.turn &&
    (!surface.host.contains(anchor.turn) ||
      !surface.page.contains(anchor.turn) ||
      readingUnitKey(anchor.turn) !== anchor.key)
  )
    anchor.turn = null;
  if (!anchor.turn && anchor.key && canLookUp) anchor.turn = remountedTurn(surface, anchor.key);
  const top = viewportOf(host).top;
  const turn = anchor.turn;
  const rect = turn && anchor.quote ? pointInTurn(anchor, turn, canLookUp) : null;
  if (rect || (turn && !anchor.quote)) {
    const delta = rect
      ? rect.top - top - anchor.lineY
      : turn!.getBoundingClientRect().top - top - anchor.turnY;
    moveTo(host, host.scrollTop + delta);
    anchor.scrollTop = host.scrollTop;
    anchor.missingSince = null;
    return 'held';
  }
  if (turn) moveTo(host, host.scrollTop + turn.getBoundingClientRect().top - top - anchor.turnY);
  else moveTo(host, anchor.scrollTop);
  if (!anchor.key && !anchor.quote) return 'held';
  anchor.missingSince ??= now;
  if (canLookUp) anchor.nextLookup = now + 300;
  return now - anchor.missingSince >= 1800 ? 'recapture' : 'waiting';
}
