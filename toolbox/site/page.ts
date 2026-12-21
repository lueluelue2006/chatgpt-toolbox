/** 官网同时挂载首页与当前对话。查找输入框或轮次时必须先限定可见页面。 */
export const ACTIVE_PAGE_ATTRIBUTE = 'data-app-shell-active-page';
export const ACTIVE_PAGE_SELECTOR = `[${ACTIVE_PAGE_ATTRIBUTE}="true"]`;
export const TURN_SELECTOR = '[data-turn-key]';
export const TURN_STATE_ATTRIBUTE = 'data-talvt-turn-state';
/** 消息在流式渲染和完成布局之间切换。语义容器由阅读、导航及附件等功能共同引用。 */
export const ASSISTANT_BODY_SELECTOR = '[data-markdown-text-style="assistant-message"]';
export const USER_BUBBLE_SELECTOR = '[data-user-message-bubble="true"]';
/** Dot 的消息没有轮次标记，每条消息是一个独立的 article，双方的文字都在 message-text 里。 */
export const DOT_MESSAGE_SELECTOR = 'article[data-message-id]';
export const DOT_BODY_SELECTOR = DOT_MESSAGE_SELECTOR + ' .message-text';
/** 附件可以放在文字气泡外，仍属于同一条用户消息。 */
export const USER_UNIT_SELECTOR = '[data-chatgpt-search-unit-key$=":user"]';
export const COMPOSER_PLACEMENT_ATTRIBUTE = 'data-composer-placement';
export const COMPOSER_SELECTOR = `form[${COMPOSER_PLACEMENT_ATTRIBUTE}]`;
export const EDITOR_SELECTOR = '[data-composer-markdown][contenteditable="true"]';

/** Dots 有独立路由。图标、搜索结果或普通聊天正文里出现 Dots 都不会切换输入模式。 */
export function isDots(doc: Document): boolean {
  return /^\/dots(?:\/|$)/u.test(doc.location.pathname);
}

export function activePage(doc: Document): Element {
  return doc.querySelector(ACTIVE_PAGE_SELECTOR) ?? doc.body ?? doc.documentElement;
}

export function composer(doc: Document): HTMLFormElement | null {
  return activePage(doc).querySelector<HTMLFormElement>(COMPOSER_SELECTOR);
}

/** 切到已有对话时，旧的首页表单可能还短暂挂着，所以同时看地址。 */
export function isNewChat(doc: Document): boolean {
  return !activeConversation(doc) && composer(doc)?.dataset.composerPlacement === 'home';
}

export function editor(doc: Document): HTMLElement | null {
  return composer(doc)?.querySelector<HTMLElement>(EDITOR_SELECTOR) ?? null;
}

/** 官网把历史消息的编辑框放在该条用户消息自己的 form 中；页底草稿属于另一个表单。 */
export function userMessageEditForm(
  doc: Document,
  target: EventTarget | null,
): HTMLFormElement | null {
  if (!(target instanceof doc.defaultView!.Element)) return null;
  const form = target.closest('form');
  return form?.closest(USER_UNIT_SELECTOR) && activePage(doc).contains(form) ? form : null;
}

export function turns(doc: Document): HTMLElement[] {
  return Array.from(activePage(doc).querySelectorAll<HTMLElement>(TURN_SELECTOR));
}

export function turnKey(turn: Element): string | null {
  return turn.getAttribute('data-turn-key') || null;
}

/** 首页与临时会话可能没有可持久引用的地址。只把网站已经分配的会话路径作为存储身份。 */
export function activeConversation(doc: Document): string | null {
  return conversationFromPath(doc.location.pathname);
}

export function conversationFromPath(path: string): string | null {
  return /(?:^|\/)c\/([\w-]+)(?:\/|$)/.exec(path)?.[1] ?? null;
}
