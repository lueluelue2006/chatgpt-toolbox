import {
  ACTIVE_PAGE_ATTRIBUTE,
  COMPOSER_SELECTOR,
  activeConversation,
  activePage,
  conversationFromPath,
  isDots,
  ASSISTANT_BODY_SELECTOR,
  DOT_MESSAGE_SELECTOR,
  TURN_SELECTOR,
  turnKey,
  USER_BUBBLE_SELECTOR,
} from './page.ts';
import { DOT_MESSAGES } from './header.ts';
import { timelineTail } from './timeline-tail.ts';
import { SIDEBAR } from './tools/sidebar.ts';

/** 官网可能替换整个时间线滚动容器。只在发现一个新容器时读取祖先的布局样式。 */
export interface ReadingSurface {
  page: Element;
  host: HTMLElement;
  /** 仅用于本标签页内识别换对话，不写入存储或诊断日志。 */
  route: string;
}

/** 新外壳切页有时只翻转活动页属性，页面节点本身会继续留在 DOM 里。 */
export const readingPageAttribute = ACTIVE_PAGE_ATTRIBUTE;

/** 页底输入框及录音控件的内部文字不参与阅读锚定位。回复内的写作块与行内编辑
 * 能移动正在读的行，必须继续观察。整个底栏挂载、时间线尺寸或实际滚动另有各自信号。 */
export function affectsReadingLayout(page: Element, change: MutationRecord): boolean {
  if (change.type === 'attributes') return true; // 活动页标志也可能在原页面之外改变。
  const target = change.target;
  if (!page.contains(target)) return false;
  const element = target.nodeType === 1 ? (target as Element) : target.parentElement;
  return !element?.closest(COMPOSER_SELECTOR) || !!element.closest(TURN_SELECTOR);
}
// 官网把真正能滚动的时间线标为这个动作区域，Dot 使用自己的消息列表。
const TIMELINE_SCROLL = '[data-app-action-timeline-scroll],' + DOT_MESSAGES;

/** 可以独立定位的一段内容：普通对话是一轮问答，Dot 是一条消息。 */
const READING_UNIT = TURN_SELECTOR + ',' + DOT_MESSAGE_SELECTOR;

export function readingUnitKey(unit: Element): string | null {
  return turnKey(unit) ?? unit.getAttribute('data-message-id');
}

export function readingRoute(doc: Document): string {
  return activeConversation(doc) ?? doc.location.pathname;
}

/** 打开已有对话或 Dot 时，官网会分几次恢复到上次或最新的位置，这期间不能锁。 */
export function siteRestoresPosition(doc: Document): boolean {
  return activeConversation(doc) !== null || isDots(doc);
}

/** 再打开同一条对话，网址中的对话编号不会变。搜索框的 Enter 激活 aria-activedescendant
 * 指向的结果，此时键盘焦点仍在输入框。必须在官网开始定位命中段落之前交还滚动权。 */
export function opensHistoryEntry(doc: Document, event: MouseEvent | KeyboardEvent): boolean {
  const win = doc.defaultView!;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented)
    return false;
  let target = event.target instanceof win.Element ? event.target : null;
  if (!target) return false;
  if (event instanceof win.KeyboardEvent) {
    if (event.key !== 'Enter' || event.repeat || event.isComposing || event.keyCode === 229)
      return false;
    if (target.matches('input[role="combobox"]')) {
      const dialog = target.closest('[role="dialog"]');
      const option = doc.getElementById(target.getAttribute('aria-activedescendant') ?? '');
      if (!option || !dialog?.contains(option) || !option.matches('[role="option"]')) return false;
      target = option;
    }
  } else if (event.button !== 0) return false;
  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download'))
    return false;
  if (
    !link.closest(SIDEBAR) &&
    !(
      link.matches('[role="option"]') &&
      link.closest('[role="listbox"]') &&
      link.closest('[role="dialog"]')?.querySelector('input[role="combobox"][aria-controls]')
    )
  )
    return false;
  return link.origin === doc.location.origin && conversationFromPath(link.pathname) !== null;
}

function scrollParent(doc: Document, child: Element, viewportOnly: boolean): HTMLElement | null {
  const win = doc.defaultView;
  if (!win) return null;
  for (let el = child.parentElement; el && el !== doc.body; el = el.parentElement) {
    const overflow = win.getComputedStyle(el).overflowY;
    if (el.clientHeight > 0 && /^(auto|scroll|overlay)$/.test(overflow)) {
      if (!viewportOnly || el.scrollHeight > el.clientHeight) return el;
    }
  }
  const root = doc.scrollingElement;
  return root instanceof win.HTMLElement && (!viewportOnly || root.scrollHeight > root.clientHeight)
    ? root
    : null;
}

/** 常规对话从已挂载的轮次向上找。没有轮次标记时，只给能确认的对话正文提供像素锁定。 */
export function findReadingSurface(
  doc: Document,
  previous: ReadingSurface | null,
): ReadingSurface | null {
  const page = activePage(doc);
  if (!page) return null;
  const route = readingRoute(doc);
  if (
    previous?.page === page &&
    previous.route === route &&
    page.contains(previous.host) &&
    previous.host.clientHeight > 0 &&
    previous.host.matches(TIMELINE_SCROLL)
  )
    return previous;
  for (const native of page.querySelectorAll<HTMLElement>(TIMELINE_SCROLL)) {
    if (native.clientHeight > 0) return { page, host: native, route };
  }
  if (
    previous?.page === page &&
    previous.route === route &&
    page.contains(previous.host) &&
    previous.host.clientHeight > 0 &&
    previous.host !== doc.scrollingElement
  )
    return previous;
  const first = page.querySelector(READING_UNIT);
  let host = first ? scrollParent(doc, first, false) : null;
  if (!host && (activeConversation(doc) || isDots(doc)) && doc.defaultView) {
    const { innerWidth, innerHeight } = doc.defaultView;
    const hit = doc.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (hit && page.contains(hit) && !hit.closest('form, nav, aside, [role="dialog"]')) {
      host = scrollParent(doc, hit, true);
    }
  }
  return host ? { page, host, route } : null;
}

/** 读者自己最新发出的一条。普通对话取当前分支的末轮，虚拟列表没挂载它时 element 为空。 */
export function latestOwnMessage(
  doc: Document,
): { key: string; element: HTMLElement | null } | null {
  if (isDots(doc)) {
    const own = activePage(doc).querySelectorAll<HTMLElement>(DOT_MESSAGE_SELECTOR + '.self');
    const element = own[own.length - 1];
    return element ? { key: element.dataset.messageId!, element } : null;
  }
  const { key, element } = timelineTail(doc);
  return key ? { key, element: element ?? null } : null;
}

export function turnAt(surface: ReadingSurface, element: Element | null): HTMLElement | null {
  const turn = element?.closest<HTMLElement>(READING_UNIT);
  return turn && surface.page.contains(turn) && surface.host.contains(turn) ? turn : null;
}

export function remountedTurn(surface: ReadingSurface, key: string): HTMLElement | null {
  // 查找仅发生在旧节点已脱离页面时。流式追加文字不会遍历整段对话。
  for (const turn of surface.host.querySelectorAll<HTMLElement>(READING_UNIT)) {
    if (surface.page.contains(turn) && readingUnitKey(turn) === key) return turn;
  }
  return null;
}

export type ReadingSpeaker = 'user' | 'assistant' | 'turn';

function readingBodies(turn: HTMLElement, speaker: ReadingSpeaker): HTMLElement[] {
  if (speaker === 'turn') return [turn];
  const selector = speaker === 'user' ? USER_BUBBLE_SELECTOR : ASSISTANT_BODY_SELECTOR;
  // 流结束时正文会再套一层同名容器。只用外层作为一次可独立定位的发言。
  return Array.from(turn.querySelectorAll<HTMLElement>(selector)).filter(
    (body) => !body.parentElement?.closest(selector) && body.closest(READING_UNIT) === turn,
  );
}

export function readingPart(turn: HTMLElement, text: Text) {
  for (const speaker of ['user', 'assistant'] as const) {
    const parts = readingBodies(turn, speaker);
    const index = parts.findIndex((body) => body.contains(text));
    if (index >= 0) return { speaker, index, root: parts[index]! };
  }
  return { speaker: 'turn' as const, index: 0, root: turn };
}

export function remountedParts(turn: HTMLElement, speaker: ReadingSpeaker, index: number) {
  const parts = readingBodies(turn, speaker);
  const previous = parts[index];
  return previous ? [previous, ...parts.filter((part) => part !== previous)] : parts;
}

export function viewportOf(host: HTMLElement) {
  const win = host.ownerDocument.defaultView!;
  const rect = host.getBoundingClientRect();
  const documentScroll = host === host.ownerDocument.scrollingElement;
  return {
    top: documentScroll ? 0 : Math.max(0, rect.top + host.clientTop),
    bottom: documentScroll ? win.innerHeight : Math.min(win.innerHeight, rect.bottom),
    left: documentScroll ? 0 : Math.max(0, rect.left + host.clientLeft),
    right: documentScroll ? win.innerWidth : Math.min(win.innerWidth, rect.right),
  };
}

const SEPARATE_SCROLL_AREAS = `dialog, [role="dialog"], [aria-modal="true"], [role="menu"], [role="listbox"], [popover], nav, [role="navigation"], aside, [${ACTIVE_PAGE_ATTRIBUTE}="false"]`;

/** 返回时间线、可能把滚轮交给时间线的原生输入表单，或自行处理手势的区域。 */
export function readingGestureTarget(
  surface: ReadingSurface,
  target: EventTarget | null,
  gesture: 'scroll' | 'focus',
): 'timeline' | HTMLFormElement | null {
  const doc = surface.host.ownerDocument;
  if (
    target === doc ||
    target === doc.defaultView ||
    target === doc.body ||
    target === doc.documentElement
  )
    return 'timeline';
  if (!(target instanceof doc.defaultView!.Element) || !surface.host.contains(target)) return null;
  if (target.closest(SEPARATE_SCROLL_AREAS)) return null;
  const control = target.closest(
    'form, input, textarea, select, [contenteditable="true"], [role="textbox"]',
  );
  if (!control) return 'timeline';
  if (gesture === 'focus') return null;
  const form = control.closest('form');
  if (form?.matches(COMPOSER_SELECTOR)) {
    return surface.page.contains(form) && surface.host.contains(form) ? form : null;
  }
  // 回复里的写作块也是 contenteditable。光标键属于编辑器，滚轮和触摸则由浏览器
  // 分配给可滚动的祖先。阅读锁必须先让开，否则它会把实际移动的时间线拉回原处。
  return target.closest(TURN_SELECTOR) ? 'timeline' : null;
}

/** 允许原生到底部、目录按钮和普通页内链接先完成自己的跳转。链接的地址不参与保存或跟踪。 */
export function isReadingJump(doc: Document, target: EventTarget | null): boolean {
  if (!(target instanceof doc.defaultView!.Element)) return false;
  const control = target.closest('button, a[href^="#"], [role="button"]');
  if (!control || !activePage(doc).contains(control)) return false;
  if (control.matches('a[href^="#"]')) return true;
  const label = [control.getAttribute('aria-label'), control.getAttribute('title')].join(' ');
  return /scroll to (?:the )?(?:bottom|end)|jump to (?:the )?(?:bottom|end)|滚动到(?:底部|末尾)|回到(?:底部|最新)|跳到(?:底部|最新)/i.test(
    label,
  );
}
