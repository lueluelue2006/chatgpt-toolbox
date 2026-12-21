import { ACTIVE_PAGE_ATTRIBUTE, activePage, isDots, TURN_SELECTOR } from './page.ts';

const TITLEBAR = '[data-app-shell-main-titlebar]';
/** 标题栏左半部分。右半部分是官网按钮排，加锁项目里的对话没有分享等按钮，那一排是空的。 */
const TITLE = '[data-app-shell-page-header]';
/** Dot 的消息列表没有轮次标记，用它自己的滚动区确认对话已经显示。 */
export const DOT_MESSAGES = '[data-role="messages-scroll"]';

/** 标题栏下沿离窗口顶部的距离。标题栏还没出现时用它平常的高度。 */
export function titlebarBottom(doc: Document): number {
  return activePage(doc).querySelector(TITLEBAR)?.getBoundingClientRect().bottom || 52;
}

/**
 * 把一个按钮放进对话标题右侧的官网按钮排。它参与官网布局，所以标题再长、官网再加按钮，
 * 都不会互相遮挡。普通对话和 Dot 的页头结构相同；没有对话内容的页面不显示。
 */
export function keepInConversationHeader(
  doc: Document,
  element: HTMLElement,
  signal: AbortSignal,
): void {
  const win = doc.defaultView!;
  let row: Element | null = null;
  // 证明当前页确实是对话的一个节点。它被官网卸载时，说明页面换了，需要重新判断。
  let witness: Element | null = null;
  let frame = 0;
  function place(): void {
    frame = 0;
    const page = activePage(doc);
    witness = page.querySelector(isDots(doc) ? DOT_MESSAGES : TURN_SELECTOR);
    const actions = witness && page.querySelector(TITLEBAR)?.lastElementChild;
    row = actions && !actions.matches(TITLE) && !actions.querySelector(TITLE) ? actions : null;
    // Dot 的官网按钮自成一组，组内比标题栏挨得更紧。由样式据此收紧，免得窄窗口里压到正文。
    element.toggleAttribute('data-tight', isDots(doc));
    if (!row) element.remove();
    else if (element.parentElement !== row) row.prepend(element);
  }
  const observer = new win.MutationObserver((records) => {
    if (frame) return;
    // 生成回复时每秒有许多变动。按钮和对话都还在原处，就不做任何查询。
    const settled = row && witness?.isConnected && element.parentElement === row && row.isConnected;
    if (settled && !records.some((record) => record.type === 'attributes')) return;
    frame = win.requestAnimationFrame(place);
  });
  observer.observe(doc.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [ACTIVE_PAGE_ATTRIBUTE],
  });
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      win.cancelAnimationFrame(frame);
      element.remove();
    },
    { once: true },
  );
  place();
}
