import { committedFiber } from '../react.ts';

/** 官网的 Locked chats 是专用侧栏行。普通项目可以同名，所以按站点的行键认领，
 * 只接受行本身的激活，行内的操作菜单、链接及拖动把手仍归官网。 */
export function isLockedSidebarRow(doc: Document, target: EventTarget | null): boolean {
  if (!(target instanceof doc.defaultView!.Element)) return false;
  const row = target.closest('button, [role="button"], a[href]');
  if (!row?.matches('[data-sidebar-cycle-item][role="button"]')) return false;
  let fiber = committedFiber(row);
  for (let depth = 0; fiber && depth < 10; depth++, fiber = fiber.return ?? null) {
    if ('key' in fiber && fiber.key === 'locked-chats') return true;
  }
  return false;
}

/** 仅确认官网四位 PIN 表单是否出现。输入内容完全留给原生控件。 */
export function hasLockedPinDialog(doc: Document): boolean {
  return !!doc.querySelector('[role="dialog"] form input[type="password"][maxlength="4"]');
}
