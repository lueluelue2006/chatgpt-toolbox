/** 搜索框刚打开时只有最近对话；有查询词以后，官网才把分类标签挂进同一个对话框。 */
const TYPES = '[role="tablist"][aria-label]';
const TAB = '[role="tab"]';
export const SEARCH_FILTER_MOUNT = `[role="dialog"], ${TYPES}, ${TYPES} ${TAB}`;

/** 用同一弹窗里的 combobox、结果分类和已选标签相互核实，避开设置页和其他搜索框。 */
export function searchFilters(element: Element) {
  const dialog = element.closest<HTMLElement>('[role="dialog"]');
  if (!dialog || dialog.getAttribute('data-state') === 'closed') return null;
  const input = dialog.querySelector<HTMLInputElement>('input[role="combobox"][aria-controls]');
  if (!input) return null;
  for (const list of dialog.querySelectorAll(TYPES)) {
    if (list.closest('[role="dialog"]') !== dialog) continue;
    const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>(`button${TAB}`));
    const chats = tabs.find(
      (tab) =>
        tab.id.endsWith('-chats-tab') || /^(?:chats?|聊天|对话)$/iu.test(tab.textContent.trim()),
    );
    const all = tabs.find(
      (tab) => tab.id.endsWith('-all-tab') || /^(?:all|全部|所有)$/iu.test(tab.textContent.trim()),
    );
    // 现行官网给筛选分配了按类别命名的 id；中英文可访问名称也能识别同一个标签组。
    if (
      !chats ||
      !all ||
      !(
        (chats.id.endsWith('-chats-tab') && all.id.endsWith('-all-tab')) ||
        /^(?:Search result types|搜索结果类型|搜索结果类别)$/iu.test(list.ariaLabel ?? '')
      )
    )
      continue;
    const selected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
    if (selected && !chats.disabled && chats.getAttribute('aria-disabled') !== 'true')
      return { dialog, list, input, chats, all, selected };
  }
  return null;
}
