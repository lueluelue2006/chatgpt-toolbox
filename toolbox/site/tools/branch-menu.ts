import { activePage, turnKey } from '../page.ts';
import { readingScroller, viewportFor } from '../navigation.ts';
import {
  elementOf,
  MENU,
  menuReplyId,
  moreReplyButtons,
  replyIdAtButton,
  replyMenuTurn,
} from './messages.ts';

export interface BranchPoint {
  turn: string;
  reply: string | null;
  fraction: number;
}

const branchName =
  /^(?:Branch in new chat|在新(?:聊天|对话)中(?:创建)?分支|分支到新(?:聊天|对话))$/iu;
const itemSelector = '[role="menuitem"]';

function label(el: Element): string {
  return (el.getAttribute('aria-label') || el.textContent || '').trim();
}
function opener(menu: Element): HTMLElement | null {
  return menu.ownerDocument.getElementById(menu.getAttribute('aria-labelledby') ?? '');
}
function controlled(button: Element): HTMLElement | null {
  const id = button.getAttribute('aria-controls');
  const menu = id && button.ownerDocument.getElementById(id);
  return menu && menu.matches(MENU) && opener(menu) === button ? menu : null;
}
function enabled(item: Element): boolean {
  return !item.hasAttribute('data-disabled') && item.getAttribute('aria-disabled') !== 'true';
}

export function hasNativeDialog(doc: Document): boolean {
  return [...doc.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].some((el) =>
    el.checkVisibility(),
  );
}
function key(el: Element, name: string): void {
  const win = el.ownerDocument.defaultView!;
  el.dispatchEvent(
    new win.KeyboardEvent('keydown', { key: name, code: name, bubbles: true, cancelable: true }),
  );
}

/** 菜单挂在 body 下。沿 aria-labelledby 回到活动对话的那条回复，正文中的同名文字不能触发分支。 */
export function branchAt(doc: Document, target: EventTarget | null) {
  const item = elementOf(target)?.closest<HTMLElement>(itemSelector);
  if (!item || !enabled(item) || !branchName.test(label(item))) return null;
  const menu = item.closest(MENU);
  const turn = menu && replyMenuTurn(menu);
  const id = turn && turnKey(turn);
  if (!menu || !turn || !id || !activePage(doc).contains(turn)) return null;
  const reply = menuReplyId(menu, turn);
  if (!reply && moreReplyButtons(turn).length !== 1) return null;
  const scroller = readingScroller(doc, turn);
  const span = scroller.scrollHeight - scroller.clientHeight;
  const offset = scroller.scrollTop + turn.getBoundingClientRect().top - viewportFor(scroller).line;
  const fraction = span > 0 ? Math.max(0, Math.min(1, offset / span)) : 0;
  const point: BranchPoint = { turn: id, reply, fraction };
  return {
    point,
    close() {
      if (menu.isConnected) key(menu, 'Escape');
    },
  };
}

/** 同一轮可以有多个操作按钮。保存了消息 ID 时必须匹配原消息，只有来源也无 ID 时才接受唯一的按钮。 */
export function matchingReply(turn: Element, point: BranchPoint): HTMLButtonElement | null {
  const buttons = moreReplyButtons(turn);
  if (!point.reply) return buttons.length === 1 ? buttons[0]! : null;
  return buttons.find((button) => replyIdAtButton(button) === point.reply) ?? null;
}

/** 先打开官网菜单，下一次再点分支。资格检查和创建分支都由官网完成。 */
export function nextBranchAction(button: HTMLButtonElement) {
  if (!button.isConnected || button.disabled) return null;
  const menu = controlled(button);
  if (!menu)
    return {
      step: 'menu',
      run: () => {
        button.focus({ preventScroll: true });
        key(button, 'ArrowDown');
      },
    };
  const item = [...menu.querySelectorAll<HTMLElement>(itemSelector)].find(
    (n) => branchName.test(label(n)) && enabled(n),
  );
  return item ? { step: 'fork', run: () => item.click() } : null;
}
