import { loadedGeneratedImage } from './images/photos.ts';
import {
  ACTIVE_PAGE_ATTRIBUTE,
  activeConversation,
  ASSISTANT_BODY_SELECTOR,
  TURN_STATE_ATTRIBUTE,
  USER_BUBBLE_SELECTOR,
} from './page.ts';
import { readSendState, type SendState } from './sending.ts';
import { timelineTail } from './timeline-tail.ts';

const STATUS = '[role="status"],[aria-live],[aria-label],button,[role="progressbar"],progress';
const HIDDEN = '[hidden],[aria-hidden="true"],[inert]';
/** 原生轮次状态、活动页、进度条和图像源都可能原地更新，另由 feature 观察正文的增删。 */
export const REPLY_ATTRIBUTES = [
  TURN_STATE_ATTRIBUTE,
  ACTIVE_PAGE_ATTRIBUTE,
  'aria-valuenow',
  'aria-label',
  'src',
];
const THINKING =
  /^(?:thinking|reasoning|正在思考|思考中|推理中)(?:\s+(?:for\s+)?\d+[\d.:\s]*(?:s|sec|seconds|秒))?\s*[.…·]*$/iu;
/** 生图占位卡上单独成段的百分比。标题会从 Creating image 换成 Sketching it out 等说法，数字一直在。 */
const PERCENT = /^(\d{1,3})\s*%$/u;
const MAKING_IMAGE =
  /(?:creating|generating|rendering) (?:an? |the )?image|image generation progress|正在(?:生成|创建|绘制)(?:图片|图像)|(?:图片|图像)生成(?:中|进度)/iu;

/** 只报告用户本页实际可观察到的阶段。后台推理开始时间没有对应 DOM 信号。 */
export interface VisiblePhase {
  thinking: boolean;
  output: boolean;
  imagePending: boolean;
  imageReady: boolean;
  imagePercent: number | null;
}

export interface ReadingFrame extends VisiblePhase, Omit<SendState, 'imageReady'> {
  conversation: string | null;
  turn: HTMLElement | null;
}

function shown(node: Element): boolean {
  return !node.closest(HIDDEN) && node.checkVisibility();
}

function statusLabel(node: Element): string {
  const name = node.getAttribute('aria-label');
  if (name) return name.trim();
  // aria-live 有时包住整轮。只读小型状态标签，避免每次更新都拼接整段长回答。
  if (node.children.length > 4 || node.querySelector(ASSISTANT_BODY_SELECTOR)) return '';
  return (node.textContent ?? '').slice(0, 100).trim();
}

function percentOf(node: Element): number | null {
  const raw = node.getAttribute('aria-valuenow') ?? node.getAttribute('value');
  if (raw === null || raw.trim() === '') return null;
  const value = Number(raw);
  const max = Number(
    node.getAttribute('aria-valuemax') ??
      node.getAttribute('max') ??
      (node.tagName === 'PROGRESS' ? 1 : 100),
  );
  const min = Number(node.getAttribute('aria-valuemin') ?? 0);
  if (!Number.isFinite(value) || !Number.isFinite(max) || !Number.isFinite(min) || max <= min)
    return null;
  return Math.max(0, Math.min(100, ((value - min) * 100) / (max - min)));
}

function hasOutput(turn: HTMLElement): boolean {
  for (const body of turn.querySelectorAll(ASSISTANT_BODY_SELECTOR)) {
    if (!shown(body)) continue;
    const walker = turn.ownerDocument.createTreeWalker(body, 4 /* NodeFilter.SHOW_TEXT */);
    for (let item = walker.nextNode(); item; item = walker.nextNode()) {
      if (
        /\S/u.test(item.nodeValue ?? '') &&
        item.parentElement &&
        !item.parentElement.closest(HIDDEN)
      )
        return true;
    }
  }
  return false;
}

function labelledActivity(turn: HTMLElement, result: VisiblePhase): void {
  // 有些原生思考/生图提示只有普通文字，没有 role=status。跳过真正的消息、隐藏子树及代码，
  // 每次只看这一轮界面框架的短标签，助手写的“正在思考”不会被当成新阶段。
  const skip = `${ASSISTANT_BODY_SELECTOR},${USER_BUBBLE_SELECTOR},[data-conversation-role="user"],${HIDDEN},pre,code,script,style`;
  const walker = turn.ownerDocument.createTreeWalker(turn, 5 /* SHOW_ELEMENT | SHOW_TEXT */, {
    acceptNode(node) {
      if (node.nodeType === 1) return (node as Element).matches(skip) ? 2 : 3;
      const value = node.nodeValue;
      if (!value || value.length > 100) return 3;
      const text = value.trim();
      return THINKING.test(text) || MAKING_IMAGE.test(text) || text.endsWith('%') ? 1 : 3;
    },
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement || !shown(node.parentElement)) continue;
    const text = (node.nodeValue ?? '').trim();
    if (THINKING.test(text)) result.thinking = true;
    if (MAKING_IMAGE.test(text)) result.imagePending = true;
    const percent = PERCENT.exec((node.parentElement.textContent ?? '').trim());
    if (!percent) continue;
    result.imagePending = true;
    result.imagePercent = Math.min(100, Number(percent[1]));
  }
}

function phases(
  turn: HTMLElement | null,
  outputAlreadySeen: boolean,
  knownImageReady: boolean,
): VisiblePhase {
  const result = {
    thinking: false,
    output: false,
    imagePending: false,
    imageReady: false,
    imagePercent: null as number | null,
  };
  if (!turn) return result;
  result.output = outputAlreadySeen || hasOutput(turn);
  result.imageReady = knownImageReady || loadedGeneratedImage(turn) !== null;
  for (const node of turn.querySelectorAll(STATUS)) {
    // 用户或者助手正文里的一句 “Thinking” 不是官网给出的阶段。
    if (!shown(node) || node.closest(`${USER_BUBBLE_SELECTOR},${ASSISTANT_BODY_SELECTOR}`))
      continue;
    const text = statusLabel(node);
    if (THINKING.test(text)) result.thinking = true;
    if (MAKING_IMAGE.test(text)) {
      result.imagePending = true;
      const meter = node.matches('progress,[role="progressbar"]')
        ? node
        : node.querySelector('progress,[role="progressbar"]');
      if (meter) result.imagePercent = percentOf(meter);
    }
  }
  labelledActivity(turn, result);
  return result;
}

export function readReadingFrame(
  doc: Document,
  previouslyOutput: HTMLElement | null = null,
): ReadingFrame {
  const tail = timelineTail(doc);
  const state = readSendState(doc, { tail });
  const turn = tail.element ?? null;
  const phase = phases(turn, !!turn && turn === previouslyOutput, state.imageReady);
  phase.output ||= tail.output;
  phase.thinking ||= tail.thinking;
  if (state.complete && !state.busy) {
    // 已完成的折叠卡片也可能仍叫 Thinking。回看时只认最终结果，无法补记曾经的思考。
    phase.thinking = false;
    phase.imagePending = false;
  }
  return { ...state, ...phase, conversation: activeConversation(doc), turn };
}

/** 只有当前轮次的正文/状态变化才构成新进展。展开上一次回复或面板计时器重绘均不能“恢复”本轮。 */
export function changedWithinTurn(records: MutationRecord[], turn: HTMLElement | null): boolean {
  if (!turn) return false;
  return records.some((record) => {
    const node =
      record.target.nodeType === 1 ? (record.target as Element) : record.target.parentElement;
    if (!node || !turn.contains(node)) return false;
    if (record.type === 'attributes') return record.attributeName === TURN_STATE_ATTRIBUTE;
    return !!node.closest(ASSISTANT_BODY_SELECTOR) || !!node.closest('[role="status"],[aria-live]');
  });
}
