import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { COMPOSER_SELECTOR } from '../../site/page.ts';
import {
  CODE_OR_EDITOR,
  elementOf,
  MESSAGE_BODY,
  popupCopyLink,
  readingLink,
  wholeMessageCopy,
} from '../../site/tools/messages.ts';
import { cleanMessageText, cleanUrl } from './clean-urls.ts';
import {
  cleanCopiedText,
  cleanHtml,
  cleanHtmlContent,
  cleanUriList,
  copyWrites,
  replace,
  type CopyAction,
} from './clipboard.ts';
import { watchReadingLinks } from './link-labels.ts';

function selectionCopy(ctx: FeatureContext): void {
  const { doc, win, signal } = ctx;
  doc.addEventListener(
    'copy',
    (event) => {
      const selected = win.getSelection();
      if (
        event.defaultPrevented ||
        !event.clipboardData ||
        !selected?.rangeCount ||
        selected.isCollapsed
      )
        return;
      const range = selected.getRangeAt(0);
      const first = elementOf(range.startContainer);
      const last = elementOf(range.endContainer);
      if (
        !first?.closest(MESSAGE_BODY) ||
        !last?.closest(MESSAGE_BODY) ||
        (first.closest(CODE_OR_EDITOR) &&
          first.closest(CODE_OR_EDITOR) === last.closest(CODE_OR_EDITOR))
      )
        return;
      const box = doc.createElement('div');
      box.append(range.cloneContents());
      const original = selected.toString();
      const plain = cleanSelectedText(original, box);
      const changedHtml = cleanHtmlContent(doc, box);
      if (plain === original && !changedHtml) return;
      event.clipboardData.setData('text/plain', plain);
      event.clipboardData.setData('text/html', box.innerHTML);
      event.preventDefault();
    },
    { signal },
  );
}

/** 浏览器的选区纯文本没有 Markdown 围栏。按原顺序跳过代码原文，保留浏览器生成的换行。 */
function cleanSelectedText(original: string, box: HTMLElement): string {
  let cursor = 0;
  let result = '';
  for (const el of box.querySelectorAll(CODE_OR_EDITOR)) {
    if (el.parentElement?.closest(CODE_OR_EDITOR)) continue;
    const literal = el.textContent ?? '';
    if (!literal) continue;
    const at = original.indexOf(literal, cursor);
    if (at < 0) return original;
    result += cleanMessageText(original.slice(cursor, at)) + literal;
    cursor = at + literal.length;
  }
  return result + cleanMessageText(original.slice(cursor));
}

/** 链接预览的「复制」可以把官网保存的原网址直接写入剪贴板，即使页面上的 href 已经去掉 UTM。
 * 在点击时认出目标链接，后续写入剪贴板时才能核对并清理同一个地址。 */
function copyActions(ctx: FeatureContext): void {
  const { doc, signal } = ctx;
  let recentHref: string | null = null;
  // 由下一次用户操作或成功写入结束；浏览器可能在权限弹窗里停很久。
  let ticket: CopyAction | null = null;
  const arm = (e: Event) => {
    const link = popupCopyLink(e.target, recentHref);
    ticket = link
      ? { kind: 'link', ...link }
      : wholeMessageCopy(e.target)
        ? { kind: 'message' }
        : null;
  };
  const options = { capture: true, signal };
  for (const name of ['pointerover', 'focusin'])
    doc.addEventListener(
      name,
      (e) => {
        const a = elementOf(e.target)?.closest('a[href]');
        if (a && readingLink(a)) recentHref = a.href;
      },
      options,
    );
  for (const name of ['pointerdown', 'click']) doc.addEventListener(name, arm, options);
  doc.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') arm(e);
      else ticket = null;
    },
    options,
  );
  doc.addEventListener(
    'focusin',
    (e) => {
      if (elementOf(e.target)?.closest(COMPOSER_SELECTOR)) {
        ticket = null;
        recentHref = null;
      }
    },
    options,
  );
  const pending = () => (signal.aborted ? null : ticket);
  const done = (action: CopyAction) => {
    if (ticket === action) ticket = null;
  };
  copyWrites(ctx, pending, done);
  nativeCopy(ctx, pending, done);
}

/** 临时文本框和 execCommand 会触发 copy 事件。只取本次操作的待写入数据。 */
function nativeCopy(
  ctx: FeatureContext,
  pending: () => CopyAction | null,
  done: (action: CopyAction) => void,
): void {
  const { win, doc, signal } = ctx;
  win.addEventListener(
    'copy',
    (e) => {
      const action = pending();
      if (!action || !e.clipboardData) return;
      const focused = doc.activeElement;
      let selected = '';
      if (
        focused instanceof win.HTMLTextAreaElement ||
        (focused instanceof win.HTMLInputElement &&
          ['text', 'url', 'search'].includes(focused.type))
      )
        selected = focused.value.slice(focused.selectionStart ?? 0, focused.selectionEnd ?? 0);
      const original =
        e.clipboardData.getData('text/plain') || selected || win.getSelection()?.toString() || '';
      const next = cleanCopiedText(original, action);
      const html = e.clipboardData.getData('text/html');
      const rich = html && cleanHtml(doc, html, action.expectedHref);
      const urls = e.clipboardData.getData('text/uri-list');
      const list = urls && cleanUriList(urls, action);
      if (next === original && html === rich && list === urls) return;
      if (original) e.clipboardData.setData('text/plain', next);
      if (rich) e.clipboardData.setData('text/html', rich);
      if (list) e.clipboardData.setData('text/uri-list', list);
      e.preventDefault();
      done(action);
    },
    { signal },
  );
}

const cleanLinks: Feature = {
  id: 'clean-links',
  name: tr('干净链接'),
  description: tr(
    '去掉回复和来源链接里的跟踪参数（如 utm_source=chatgpt.com），点开和复制都是干净的网址。',
  ),
  start(ctx) {
    const { win, doc, signal } = ctx;
    const update = watchReadingLinks(ctx);
    const beforeLink = (e: Event) => {
      const anchor = elementOf(e.target)?.closest('a[href]');
      if (anchor) update(anchor);
    };
    for (const name of ['pointerdown', 'contextmenu', 'click', 'auxclick', 'dragstart'])
      doc.addEventListener(name, beforeLink, { capture: true, signal });

    // 工具卡也能构造临时 a 并立即 click，未挂入页面的节点不会经过 document 的捕获监听。
    const anchors = win.HTMLAnchorElement.prototype;
    const click = anchors.click;
    replace(ctx, anchors, 'click', function (this: HTMLAnchorElement) {
      if (signal.aborted || this.ownerDocument !== doc) return click.call(this);
      if (this.isConnected) update(this);
      else {
        const original = this.getAttribute('href') ?? '';
        const next = cleanUrl(original);
        if (next !== original) {
          this.setAttribute('href', next);
          try {
            return click.call(this);
          } finally {
            // 临时节点可能由官网重用；浏览器取得目标后就还回它原来的属性。
            if (this.getAttribute('href') === next) this.setAttribute('href', original);
          }
        }
      }
      return click.call(this);
    });
    // 引用卡和整块操作按钮可以没有 href。官网在完成自己的检查后才给出目标，
    // 所以在真正打开时清理参数，保留官网挑选的目标窗口和安全确认流程。
    const open = win.open;
    replace(ctx, win, 'open', function (url?: string | URL, target?: string, features?: string) {
      if (signal.aborted) return open.call(win, url, target, features);
      const input = url === undefined ? '' : String(url);
      const clean = cleanUrl(input);
      return open.call(win, clean === input ? url : clean, target, features);
    });
    copyActions(ctx);
    selectionCopy(ctx);
  },
};
export default cleanLinks;
