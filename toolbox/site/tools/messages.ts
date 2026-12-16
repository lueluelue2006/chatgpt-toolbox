import {
  ASSISTANT_BODY_SELECTOR,
  COMPOSER_SELECTOR,
  DOT_BODY_SELECTOR,
  TURN_SELECTOR,
  USER_BUBBLE_SELECTOR,
} from '../page.ts';
import { committedProps } from '../react.ts';
import { machineId, object } from '../turn-metadata.ts';

export const MESSAGE_BODY = [ASSISTANT_BODY_SELECTOR, USER_BUBBLE_SELECTOR, DOT_BODY_SELECTOR].join(
  ',',
);
export const LINKS = 'a[href]';
const POPUP =
  '[role="tooltip"],[role="menu"],[role="dialog"],[data-radix-popper-content-wrapper],[data-floating-ui-portal]';
export const MENU = '[role="menu"][data-radix-menu-content]';
export const CODE_OR_EDITOR = 'pre,code,textarea,input,[contenteditable="true"]';
const MORE = /^(?:More actions|更多操作)$/iu;
const COPY = /^(?:Copy(?: message| response)?|复制(?:消息|回复)?)$/iu;

export function elementOf(node: Node | EventTarget | null): Element | null {
  if (!node || !('nodeType' in node)) return null;
  return node.nodeType === 1 ? (node as Element) : (node as Node).parentElement;
}

export function messageLink(el: Element): boolean {
  return el.localName === 'a' && !!el.closest(MESSAGE_BODY) && !el.closest(CODE_OR_EDITOR);
}

/** 官网来源列表和悬浮预览可以挂在回复容器之外。外部网页链接仍是阅读操作。 */
export function readingLink(el: Element): el is HTMLAnchorElement {
  if (el.localName !== 'a' || el.closest(CODE_OR_EDITOR)) return false;
  const anchor = el as HTMLAnchorElement;
  return (
    messageLink(anchor) ||
    (/^https?:$/u.test(anchor.protocol) && anchor.origin !== el.ownerDocument.location.origin)
  );
}

export function ownerTurn(el: Element): HTMLElement | null {
  return el.closest<HTMLElement>(TURN_SELECTOR);
}

/** 官网的“复制代码”按钮也叫 Copy，但在正文内。整条回复的复制按钮和 More actions 是同排原生控件。 */
export function wholeMessageCopy(target: EventTarget | null): boolean {
  const button = elementOf(target)?.closest<HTMLButtonElement>('button');
  if (
    !button ||
    !ownerTurn(button) ||
    button.closest(CODE_OR_EDITOR) ||
    button.closest(MESSAGE_BODY)
  )
    return false;
  return COPY.test(button.getAttribute('aria-label') ?? '');
}

/** 一种预览把按钮和外链放在 Radix 浮层，另一种是网址、外跳和复制并排的小工具条。
 * 后者没有义务提供 aria-controls。遇到泛称 Copy 的按钮，交给写入端核对它实际复制的网址。 */
export function popupCopyLink(
  target: EventTarget | null,
  recentHref: string | null,
): { expectedHref?: string } | null {
  const element = elementOf(target);
  if (!element || element.closest(CODE_OR_EDITOR + ',' + COMPOSER_SELECTOR)) return null;
  const button = element.closest(
    'button,[role="button"],[role="menuitem"],[tabindex][aria-label],[tabindex][aria-describedby]',
  );
  if (!button) {
    // 有些来源工具条只给图标绑定事件。即使官网改了标签，仍可用最近阅读的地址核对单条 URL。
    return recentHref &&
      !ownerTurn(element) &&
      !element.closest('nav,header,footer,[data-toolbox-ui]')
      ? { expectedHref: recentHref }
      : null;
  }
  const popup = button.closest(POPUP);
  const hints = [
    button.getAttribute('aria-label'),
    button.getAttribute('title'),
    button.textContent,
  ];
  for (const id of (button.getAttribute('aria-describedby') ?? '').split(/\s+/u))
    if (id) hints.push(button.ownerDocument.getElementById(id)?.textContent ?? null);
  const names = hints.map((s) => s?.trim() ?? '').filter(Boolean);
  if (
    names.some((s) =>
      /^(?:Copy (?:the )?(?:link|URL)(?: address)?|复制(?:链接|网址|链接地址))$/iu.test(s),
    )
  )
    return {};
  const generic = names.some((s) => /^(?:Copy(?: to clipboard)?|复制(?:到剪贴板)?)$/iu.test(s));
  if (names.length && !generic) return null;
  // 从按钮往上找相邻的网址，止于此浮层或页面地标，避免误把整篇回复当作一个链接预览。
  for (
    let row = button.parentElement, level = 0;
    row && level < 5;
    row = row.parentElement, level++
  ) {
    if (
      row.matches('body,html,main,nav,form,' + TURN_SELECTOR + ',' + MESSAGE_BODY) ||
      row.querySelector('pre,main,nav,form,' + TURN_SELECTOR)
    )
      break;
    const links = new Set(
      [...row.querySelectorAll<HTMLAnchorElement>(LINKS)]
        .filter(
          (a) => /^https?:$/u.test(a.protocol) && a.origin !== a.ownerDocument.location.origin,
        )
        .map((a) => a.href),
    );
    if (links.size === 1) return { expectedHref: [...links][0]! };
    if (links.size > 1 || row === popup || row.matches('[role="main"],[role="region"]')) break;
  }
  return (generic || !names.length) && recentHref && !ownerTurn(button)
    ? { expectedHref: recentHref }
    : null;
}

export function replyMenuTurn(menu: Element): HTMLElement | null {
  if (!menu.matches(MENU)) return null;
  // Radix 将菜单挂在 body 下。aria-labelledby 指回实际打开菜单的按钮，避免借用别的回复。
  const id = menu.getAttribute('aria-labelledby');
  const trigger = id ? menu.ownerDocument.getElementById(id) : null;
  return trigger && MORE.test(trigger.getAttribute('aria-label') ?? '') ? ownerTurn(trigger) : null;
}

export function moreReplyButtons(turn: Element): HTMLButtonElement[] {
  return [...turn.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="menu"]')].filter(
    (button) =>
      ownerTurn(button) === turn &&
      MORE.test(button.getAttribute('aria-label') ?? '') &&
      !button.closest(MESSAGE_BODY + ',' + CODE_OR_EDITOR),
  );
}

/** 搜索单元标记以轮次区分条目，与实际回复消息 ID 不同。官网在更多操作所属的组件上
 * 提供 assistantItem.messageId，此 ID 才能与已收到的模型元数据精确对应。 */
export function menuReplyId(menu: Element, turn: Element): string | null {
  const id = menu.getAttribute('aria-labelledby');
  const button = id ? menu.ownerDocument.getElementById(id) : null;
  if (!button || ownerTurn(button) !== turn) return null;
  return replyIdAtButton(button);
}

export function replyIdAtButton(button: Element): string | null {
  for (const props of committedProps(button)) {
    if (Object.hasOwn(props, 'data-turn-key')) break;
    const messageId = machineId(object(props.assistantItem)?.messageId);
    if (messageId) return messageId;
  }
  return null;
}
