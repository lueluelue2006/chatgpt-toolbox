import { tr } from '../../core/i18n.ts';
import { besideCorner } from '../../core/corner.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { icon } from '../../core/icon.ts';
import { titlebarBottom } from '../../site/header.ts';
import {
  copiedUserPrompt,
  draftField,
  hasAttachments,
  isDots,
  selectedUserText,
  temporaryChat,
} from '../../site/input/controls.ts';
import { insertText, readDraft } from '../../site/input/text.ts';
import { activeConversation } from '../../site/page.ts';
import css from './copy-draft.css';

const TICKET = 'chatgpt-toolbox:copied-prompt-draft:v1';
const MAX_AGE = 90_000;
interface Ticket {
  text: string;
  temporary: boolean;
  time: number;
}

export function decodeDraftTicket(raw: string, now: number): Ticket | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !data ||
      typeof data !== 'object' ||
      !('text' in data) ||
      typeof data.text !== 'string' ||
      !data.text.trim() ||
      !('temporary' in data) ||
      typeof data.temporary !== 'boolean' ||
      !('time' in data) ||
      typeof data.time !== 'number' ||
      !Number.isFinite(data.time) ||
      data.time > now ||
      now - data.time > MAX_AGE
    )
      return null;
    return { time: data.time, temporary: data.temporary, text: data.text };
  } catch {
    // 标签页中断后可能留下过期的临时票据，无须接着跳转。
    return null;
  }
}

function receive(ctx: FeatureContext): void {
  const { doc, win } = ctx;
  const store = win.sessionStorage;
  const raw = store.getItem(TICKET);
  if (!raw) return;
  const ticket = decodeDraftTicket(raw, Date.now());
  if (!ticket || doc.location.pathname !== '/' || temporaryChat(doc) !== ticket.temporary) {
    store.removeItem(TICKET);
    return;
  }
  let frame = 0;
  let settled = false;
  const observer = new win.MutationObserver(schedule);
  const timer = win.setTimeout(clear, MAX_AGE - (Date.now() - ticket.time));
  function clear(): void {
    settled = true;
    observer.disconnect();
    win.cancelAnimationFrame(frame);
    win.clearTimeout(timer);
    if (store.getItem(TICKET) === raw) store.removeItem(TICKET);
  }
  function schedule(): void {
    if (settled || frame || !draftField(doc)) return;
    // 首页输入框先挂载，官网再恢复自己的草稿。连续两个绘制帧后重查，避免覆盖已有输入。
    frame = win.requestAnimationFrame(() => {
      frame = win.requestAnimationFrame(fill);
    });
  }
  function fill(): void {
    frame = 0;
    if (settled || !ticket) return;
    const field = draftField(doc);
    if (!field) return;
    clear();
    if (
      doc.location.pathname !== '/' ||
      activeConversation(doc) ||
      temporaryChat(doc) !== ticket.temporary
    )
      return;
    if (readDraft(field) || hasAttachments(doc)) {
      ctx.notify(tr('首页已经有草稿，复制的提示词仍可从剪贴板粘贴'));
      return;
    }
    if (!insertText(field, ticket.text, 'end'))
      ctx.notify(tr('官网输入框未接收草稿，可以手动粘贴'));
  }
  ctx.onCleanup(clear);
  observer.observe(doc.documentElement, { childList: true, subtree: true });
  schedule();
}

const COMPOSE = 'M12 20h8M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4z';

function offerButton(doc: Document): { host: HTMLElement; button: HTMLButtonElement } {
  const host = doc.createElement('div');
  host.dataset.toolboxUi = 'copy-prompt';
  const button = doc.createElement('button');
  button.type = 'button';
  button.append(icon(doc, COMPOSE), tr('用这条发起新对话'));
  const style = doc.createElement('style');
  style.textContent = css;
  host.attachShadow({ mode: 'open' }).append(style, button);
  // 官网的按钮离标题栏下沿还有一段空白，稍微往上借一点，就不会压到第一条消息。
  host.style.top = titlebarBottom(doc) - 4 + 'px';
  return { host, button };
}

/** 用首页的临时票据交接。票据只在本标签的 sessionStorage 里，一分半后作废。 */
function openWith(ctx: FeatureContext, text: string): boolean {
  const { doc, win } = ctx;
  const existing = draftField(doc);
  if ((existing && readDraft(existing).trim()) || hasAttachments(doc)) {
    ctx.notify(tr('当前还有草稿或附件，先处理后再打开新对话'));
    return false;
  }
  const temporary = temporaryChat(doc);
  const next = new URL('/', doc.location.origin);
  if (temporary) next.searchParams.set('temporary-chat', 'true');
  try {
    win.sessionStorage.setItem(TICKET, JSON.stringify({ text, temporary, time: Date.now() }));
  } catch (error) {
    ctx.report(tr('复制提示词'), error instanceof Error ? error.message : tr('无法暂存草稿'));
    ctx.notify(tr('无法暂存这份草稿，复制的提示词仍在剪贴板'));
    return false;
  }
  doc.location.assign(next.href);
  return true;
}

export function installCopyDraft(ctx: FeatureContext): void {
  const { doc, win } = ctx;
  let shown: HTMLElement | null = null;
  let timer = 0;
  let unplace = () => {};
  function dismiss(): void {
    unplace();
    shown?.remove();
    shown = null;
    win.clearTimeout(timer);
  }
  function offer(text: string | null): void {
    if (!text?.trim() || isDots(doc) || !doc.body) return;
    dismiss();
    const { host, button } = offerButton(doc);
    const from = doc.location.href;
    button.addEventListener('click', () => {
      if (from !== doc.location.href || openWith(ctx, text)) dismiss();
    });
    shown = host;
    // 目录打开、收起或出现“返回”时，按钮跟着往左让。
    unplace = besideCorner((taken) => (host.style.right = Math.max(taken, 8) + 4 + 'px'));
    doc.body.append(host);
    timer = win.setTimeout(dismiss, 12_000);
  }
  doc.addEventListener('click', (event) => offer(copiedUserPrompt(doc, event.target)), {
    signal: ctx.signal,
  });
  doc.addEventListener('copy', () => offer(selectedUserText(doc)), { signal: ctx.signal });
  ctx.onCleanup(dismiss);
  receive(ctx);
}
