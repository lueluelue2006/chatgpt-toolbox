import { editor } from '../page.ts';
import { hasAttachments } from '../input/attachment-state.ts';

/** ProseMirror 用段落和硬换行表现纯文本，单个空段落里的 br 只供光标定位。 */
function line(node: Node): string | null {
  if (node.nodeType === 3) return node.textContent ?? '';
  if (node.nodeType !== 1) return '';
  const el = node as HTMLElement;
  if (el.tagName === 'BR') return el.classList.contains('ProseMirror-trailingBreak') ? '' : '\n';
  // 官网的纯文本粘贴事务用这个 span 记录“按字面发送”，包括队列自行回填的文字。
  // 遇到它仍要检查子节点；带链接、加粗等编辑标记的草稿继续由用户自己送出。
  if (el.tagName !== 'P' && el.tagName !== 'DIV' && !el.matches('span[data-prompt-literal-paste]'))
    return null;
  if (el.childNodes.length === 1 && el.firstElementChild?.tagName === 'BR') return '';
  const parts = Array.from(el.childNodes, line);
  return parts.some((part) => part === null) ? null : parts.join('');
}

export function plainDraft(doc: Document): string | null {
  const field = editor(doc);
  if (!field || hasAttachments(doc)) return null;
  const lines: string[] = [];
  let previousBlock = false;
  for (const child of field.childNodes) {
    const value = line(child);
    if (value === null) return null;
    const block = child.nodeType === 1 && /^(?:P|DIV)$/u.test((child as HTMLElement).tagName);
    if (lines.length && (block || previousBlock)) lines.push('\n');
    lines.push(value);
    previousBlock = block;
  }
  return lines.join('');
}

/** 每次编辑都重新核对原稿；原生聚焦也可能恢复一份较新的自动保存草稿。 */
export function replaceDraft(doc: Document, expected: string, replacement: string): boolean {
  const field = editor(doc);
  const win = doc.defaultView;
  if (!field || !win || plainDraft(doc) !== expected) return false;
  field.focus({ preventScroll: true });
  if (editor(doc) !== field || plainDraft(doc) !== expected) return false;
  const selection = doc.getSelection();
  if (!selection) return false;
  const range = doc.createRange();
  range.selectNodeContents(field);
  selection.removeAllRanges();
  selection.addRange(range);
  if (replacement.length > 0) {
    // 纯文本 paste 走官网输入事务，能保留段落且避免把 Markdown 符号当快捷输入格式。
    const clipboard = new win.DataTransfer();
    clipboard.setData('text/plain', replacement);
    const unhandled = field.dispatchEvent(
      new win.ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: clipboard,
      }),
    );
    if (unhandled && plainDraft(doc) === expected)
      doc.execCommand('insertText', false, replacement);
  } else {
    doc.execCommand('delete', false);
  }
  return editor(doc) === field && plainDraft(doc) === replacement;
}
