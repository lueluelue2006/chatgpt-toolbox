type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

/** 不同版本的 Chrome 对应两种光标 API。阅读锁和图钉从同一个命中节点开始定位。 */
export function caretAtPoint(
  document: Document,
  x: number,
  y: number,
): { node: Node; offset: number } | null {
  const doc = document as CaretDocument;
  const caret = doc.caretPositionFromPoint?.(x, y);
  const legacy = caret ? null : doc.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? legacy?.startContainer;
  const offset = caret?.offset ?? legacy?.startOffset;
  return node && offset !== undefined ? { node, offset } : null;
}

/** 浏览器给的是文本节点内的偏移。保存前折算为整条消息的偏移，重渲染后的节点也能复用。 */
export function offsetAtPoint(root: HTMLElement, x: number, y: number): number | null {
  const caret = caretAtPoint(root.ownerDocument, x, y);
  if (!caret || !root.contains(caret.node)) return null;
  const range = root.ownerDocument.createRange();
  range.selectNodeContents(root);
  range.setEnd(caret.node, caret.offset);
  return range.toString().length;
}

/** 某个位置所在的那段连续文字，在整条消息里从哪到哪。官网用换行标签分行，一行就是一段。 */
export function textSpan(root: HTMLElement, absolute: number): [start: number, end: number] | null {
  const walker = root.ownerDocument.createTreeWalker(root, 4);
  let start = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const end = start + (node.nodeValue?.length ?? 0);
    if (end > start && absolute <= end) return [start, end];
    start = end;
  }
  return null;
}

/** 文字钉只定位官网文本，不在 React 管理的正文里嵌入 DOM。 */
export function textRange(root: HTMLElement, absolute: number): Range | null {
  const walker = root.ownerDocument.createTreeWalker(root, 4);
  let remaining = Math.max(0, absolute);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const size = node.nodeValue?.length ?? 0;
    if (size > 0 && remaining <= size) {
      const range = root.ownerDocument.createRange();
      const start = Math.min(remaining, size - 1);
      range.setStart(node, start);
      range.setEnd(node, start + 1);
      return range;
    }
    remaining -= size;
  }
  return null;
}

export function textRect(root: HTMLElement, absolute: number): DOMRect | null {
  const rect = textRange(root, absolute)?.getBoundingClientRect();
  return rect && rect.height > 0 ? rect : null;
}
