import { tr } from '../core/i18n.ts';
import {
  activePage,
  turns,
  TURN_SELECTOR,
  USER_BUBBLE_SELECTOR as USER,
  USER_UNIT_SELECTOR,
  ASSISTANT_BODY_SELECTOR as ANSWER,
} from './page.ts';
import { findReadingSurface, viewportOf, isReadingJump } from './reading-position.ts';

/** 元素引用只在当前 DOM 批次有效。虚拟列表卸载后由功能层保留下面的纯值字段。 */
export interface NavMessage {
  key: string;
  turnId: string;
  role: 'user' | 'assistant';
  aliases: string[];
  label: string;
  element: HTMLElement;
}

const UNIT = '[data-chatgpt-search-unit-key]';
const TURN = TURN_SELECTOR;

function leadText(element: HTMLElement): string {
  const walker = element.ownerDocument.createTreeWalker(element, 4);
  let value = '';
  while (value.length < 140 && walker.nextNode())
    value += walker.currentNode.nodeValue?.slice(0, 140) ?? '';
  return value.replace(/\s+/g, ' ').trim().slice(0, 120);
}

function describe(element: HTMLElement, turn: HTMLElement, role: NavMessage['role']): NavMessage {
  const turnId = turn.getAttribute('data-turn-key') ?? '';
  const unitElement = element.closest(UNIT);
  const unit = unitElement?.getAttribute('data-chatgpt-search-unit-key') ?? '';
  const nativeId = element.closest('[data-message-id]')?.getAttribute('data-message-id') ?? '';
  // 一个搜索单元可包含多个底层消息。只把官网明确列出的标识作为旧图钉的匹配依据。
  const searchIds = unitElement?.getAttribute('data-chatgpt-search-message-ids') ?? '';
  const ids = searchIds.match(/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/gi) ?? [];
  const aliases = [...new Set([nativeId, unit, ...ids, turnId].filter(Boolean))];
  const key = (nativeId || unit || turnId) + '|' + role;
  return {
    key,
    role,
    aliases,
    turnId,
    element,
    label: leadText(element) || (role === 'user' ? tr('用户消息') : tr('助手回复')),
  };
}

/** 回复完成后正文可能再嵌一层同标记节点，只取最外层，避免目录里出现重复条目。 */
export function mountedMessages(doc: Document): NavMessage[] {
  const found = new Map<string, NavMessage>();
  for (const turn of turns(doc)) {
    for (const el of turn.querySelectorAll<HTMLElement>(
      [USER, ANSWER, USER_UNIT_SELECTOR].join(', '),
    )) {
      // 纯附件消息可能没有文字气泡。官网仍把它标为用户搜索单元，目录要保留这一条。
      const unit = el.matches(USER_UNIT_SELECTOR);
      if (unit && !el.matches(USER) && el.querySelector(USER)) continue;
      const role = el.matches(USER) || unit ? 'user' : 'assistant';
      if (el.parentElement?.closest(role === 'user' ? USER : ANSWER) || el.closest(TURN) !== turn)
        continue;
      const item = describe(el, turn, role);
      if (!found.has(item.key)) found.set(item.key, item);
    }
  }
  return [...found.values()];
}

export function messageAt(doc: Document, el: Element): NavMessage | null {
  const body = el.closest<HTMLElement>(USER + ', ' + ANSWER);
  const turn = body?.closest<HTMLElement>(TURN);
  if (!body || !turn || !activePage(doc).contains(body)) return null;
  const role = body.matches(USER) ? 'user' : 'assistant';
  const outer = body.parentElement?.closest<HTMLElement>(role === 'user' ? USER : ANSWER);
  return describe(outer ?? body, turn, role);
}

export function hasTimeline(doc: Document): boolean {
  return !!activePage(doc).querySelector(TURN);
}

export function affectsTimeline(node: Node, descendants = true): boolean {
  const element = node.nodeType === 1 ? (node as Element) : node.parentElement;
  return (
    !!element &&
    (element.matches(TURN) ||
      (descendants && !!element.querySelector?.(TURN)) ||
      !!element.closest(TURN))
  );
}

/** 官网可能在 main 内建立独立滚动容器。只移动与当前对话正文真正相连的滚动区域。 */
export function readingScroller(doc: Document, item?: HTMLElement): HTMLElement {
  return (
    findReadingSurface(doc, null)?.host ??
    ((item?.ownerDocument.scrollingElement ?? doc.documentElement) as HTMLElement)
  );
}

export function viewportFor(scroller: HTMLElement): { top: number; bottom: number; line: number } {
  const { top, bottom } = viewportOf(scroller);
  return { top, bottom, line: top + Math.min(110, Math.max(28, (bottom - top) * 0.17)) };
}

/** 原生滚到底按钮可能藏在输入框附近。仅辨认可访问名称明确的按钮，正文里的按钮不算。 */
export function isBottomControl(doc: Document, target: Element): boolean {
  const button = target.closest('button');
  if (!button || button.closest(TURN) || !activePage(doc).contains(button)) return false;
  return isReadingJump(doc, button);
}

/** 自定义 GPT 的会话可能有 /g/ 前缀。保留官网自己的路径，同时只接受可核实的本站会话链接。 */
export function savedConversationUrl(doc: Document, id: string, path?: string): URL | null {
  if (!/^[\w-]{1,180}$/.test(id)) return null;
  const plain = '/c/' + encodeURIComponent(id);
  const known =
    path &&
    /^\/(?:g\/[\w-]+\/)?c\/[\w-]+\/?$/.test(path) &&
    path.replace(/\/$/, '').endsWith(plain);
  return new URL(known && path ? path : plain, doc.location.origin);
}
