import type { DraftField } from './controls.ts';

export function normalizeLines(value: string): string {
  return value.replace(/\r\n?/g, '\n');
}

function isTextarea(field: DraftField): field is HTMLTextAreaElement {
  return field.tagName === 'TEXTAREA';
}

export function readDraft(field: DraftField): string {
  if (isTextarea(field)) return normalizeLines(field.value);
  // 空 ProseMirror 段落带一个占位换行。没有可见字符时保持空稿语义。
  if (!(field.textContent ?? '').trim() && !field.querySelector('img,[contenteditable="false"]')) {
    return (field.textContent ?? '').length
      ? normalizeLines(field.innerText ?? field.textContent ?? '')
      : '';
  }
  return normalizeLines(field.innerText ?? field.textContent ?? '');
}

/** Prompt 只在最前面增加文字，避免拆掉官网的链接或文本格式。无法表达的内联实体留给用户确认。 */
export function hasOpaqueContent(field: DraftField): boolean {
  if (isTextarea(field)) return false;
  return [...field.querySelectorAll('img,[contenteditable="false"]')].some(
    (node) => !node.closest('a[href]') && !node.querySelector('a[href]'),
  );
}

function selectText(field: DraftField, position: 'start' | 'end' | 'selection'): void {
  field.focus({ preventScroll: true });
  if (position === 'selection') return;
  if (isTextarea(field)) {
    const at = position === 'start' ? 0 : field.value.length;
    field.setSelectionRange(at, at);
    return;
  }
  const doc = field.ownerDocument;
  const range = doc.createRange();
  const start = position === 'start';
  const block = (start ? field.firstElementChild : field.lastElementChild) ?? field;
  const leaf = start ? block.firstChild : block.lastChild;
  // 首尾要落在段落内，以便 ProseMirror 能把浏览器选区换算成它的文档位置。
  if (leaf?.nodeType === 3) range.setStart(leaf, start ? 0 : (leaf.textContent ?? '').length);
  else {
    range.selectNodeContents(block);
    range.collapse(start);
  }
  range.collapse(true);
  const selection = doc.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  // Chrome 的原生 selectionchange 是异步的。紧随其后的 paste 使用编辑器内部同步的选区，
  // 若不先通知，前缀会被插到原光标（通常是草稿末尾）。
  doc.dispatchEvent(new doc.defaultView!.Event('selectionchange'));
}

/** 使用原生编辑事务维持撤销栈。网站会接管 paste 并解析段落；浏览器编辑命令负责标准输入框。 */
export function insertText(
  field: DraftField,
  text: string,
  position: 'start' | 'end' | 'selection' = 'selection',
): boolean {
  const doc = field.ownerDocument;
  const win = doc.defaultView!;
  selectText(field, position);
  if (isTextarea(field)) {
    const begin = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? begin;
    field.setRangeText(text, begin, end, 'end');
    field.dispatchEvent(
      new win.InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }),
    );
    return true;
  }
  if (text === '\n' && typeof doc.execCommand === 'function' && doc.execCommand('insertLineBreak'))
    return true;
  if (
    text.includes('\n') &&
    typeof win.DataTransfer === 'function' &&
    typeof win.ClipboardEvent === 'function'
  ) {
    const data = new win.DataTransfer();
    data.setData('text/plain', text);
    const event = new win.ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: data,
    });
    if (!field.dispatchEvent(event)) return true;
  }
  return typeof doc.execCommand === 'function' && doc.execCommand('insertText', false, text);
}
