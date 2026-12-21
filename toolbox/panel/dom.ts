/** 所有文案（包括自定义设置与诊断）按纯文本插入工具箱自己的 Shadow DOM。 */
export function element<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  text = '',
  className = '',
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function button(doc: Document, text: string, action: () => void): HTMLButtonElement {
  const node = element(doc, 'button', text);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}
