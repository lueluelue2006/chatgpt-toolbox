/** 文字只保存在当前标签页的内存里。短前后文可以跨越分词 span，重建 DOM 后仍指向同一句。 */
export interface ReadingQuote {
  before: string;
  after: string;
  at: number;
}

export interface TextPoint {
  text: Text;
  offset: number;
}

const SIDE = 36;

function walker(root: Element): TreeWalker {
  return root.ownerDocument.createTreeWalker(
    root,
    root.ownerDocument.defaultView!.NodeFilter.SHOW_TEXT,
  );
}

/** 仅在用户停下滚动或首次锁定时采样。在同一轮内记下字符序号，重复段落可据此消歧。 */
export function rememberQuote(root: Element, point: TextPoint): ReadingQuote | null {
  const scan = walker(root);
  let priorChars = 0;
  let tail = '';
  let current: Node | null;
  while ((current = scan.nextNode())) {
    const text = current as Text;
    if (text === point.text) {
      const offset = Math.min(Math.max(0, point.offset), text.length);
      const before = (tail + text.data.slice(Math.max(0, offset - SIDE), offset)).slice(-SIDE);
      let after = text.data.slice(offset, offset + SIDE);
      while (after.length < SIDE && (current = scan.nextNode())) {
        after += (current as Text).data.slice(0, SIDE - after.length);
      }
      return { before, after, at: priorChars + offset };
    }
    priorChars += text.length;
    if (text.length) tail = (tail + text.data.slice(-SIDE)).slice(-SIDE);
  }
  return null;
}

function nearestIndex(haystack: string, before: string, after: string, at: number): number {
  const needle = before + after;
  if (!needle) return -1;
  let best = -1;
  let distance = Infinity;
  for (let from = 0; from <= haystack.length - needle.length;) {
    const start = haystack.indexOf(needle, from);
    if (start < 0) break;
    const index = start + before.length;
    const delta = Math.abs(index - at);
    if (delta < distance) {
      best = index;
      distance = delta;
    }
    if (index >= at) break;
    from = start + 1;
  }
  return best;
}

/** 官网把流式正文换成最终排版时，原来的一段文字可能分到了好几个新节点中。 */
export function recoverQuote(root: Element, quote: ReadingQuote): TextPoint | null {
  const scan = walker(root);
  const texts: Text[] = [];
  const pieces: string[] = [];
  let current: Node | null;
  while ((current = scan.nextNode())) {
    const text = current as Text;
    if (text.length) {
      texts.push(text);
      pieces.push(text.data);
    }
  }
  const full = pieces.join('');
  let at = nearestIndex(full, quote.before, quote.after, quote.at);
  if (at < 0 && quote.before.length + quote.after.length >= 16) {
    // 排版也可能插入脚注或按钮。只缩短匹配上下文，不在别的消息里猜一个相似位置。
    at = nearestIndex(full, quote.before.slice(-8), quote.after.slice(0, 8), quote.at);
  }
  if (at < 0) return null;
  for (const text of texts) {
    if (at < text.length) return { text, offset: at };
    at -= text.length;
  }
  const last = texts.at(-1);
  return last ? { text: last, offset: last.length - 1 } : null;
}
