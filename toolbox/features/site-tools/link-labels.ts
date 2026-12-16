import type { FeatureContext } from '../../core/feature.ts';
import { CODE_OR_EDITOR, LINKS, readingLink } from '../../site/tools/messages.ts';
import { onElements } from './observe.ts';
import { cleanUrl, trackingCuts } from './tracking-parameters.ts';

type Change = { before: string; after: string };

/** 原生菜单、读屏与富文本各自会读取地址；保留普通标题文字。 */
export function cleanLinkAttributes(
  anchor: Element,
  write: (name: string, before: string, after: string) => void,
): void {
  for (const name of ['href', 'title', 'aria-label']) {
    const before = anchor.getAttribute(name);
    if (!before) continue;
    const after = cleanUrl(before);
    if (after !== before) write(name, before, after);
  }
}

/** 一个网址有时被官网切成多个 span。按原文偏移只改对应文本，保留图标、样式和 React 的节点引用。 */
export function cleanAnchorLabel(anchor: Element, write: (node: Text, next: string) => void): void {
  const label = anchor.textContent ?? '';
  if (!/(?:utm|%[\da-f]{2})/iu.test(label) || anchor.querySelector(CODE_OR_EDITOR)) return;
  const raw = label.trim();
  if (/\s/u.test(raw)) return;
  let prefix = '';
  if (!/^(?:https?:)?\/\//iu.test(raw)) {
    const href = URL.parse(anchor.getAttribute('href') ?? '', anchor.ownerDocument.baseURI);
    if (!href?.host || !raw.toLowerCase().startsWith(href.host.toLowerCase() + '/')) return;
    prefix = href.protocol + '//';
  }
  const cuts = trackingCuts(prefix + raw);
  if (!cuts.length) return;
  const walker = anchor.ownerDocument.createTreeWalker(anchor, 4);
  let position = prefix.length - label.indexOf(raw);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const old = node.data;
    const end = position + old.length;
    let next = old;
    for (let i = cuts.length - 1; i >= 0; i--) {
      const cut = cuts[i]!;
      if (cut.end <= position || cut.start >= end) continue;
      next = next.slice(0, Math.max(0, cut.start - position)) + next.slice(cut.end - position);
    }
    if (next !== old) write(node, next);
    position = end;
  }
}

export function watchReadingLinks(ctx: FeatureContext): (anchor: Element) => void {
  const attributes = new WeakMap<Element, Map<string, Change>>();
  const texts = new WeakMap<Text, Change>();
  const update = (anchor: Element) => {
    if (!readingLink(anchor)) return;
    cleanLinkAttributes(anchor, (name, before, after) => {
      const saved = attributes.get(anchor) ?? new Map<string, Change>();
      saved.set(name, { before, after });
      attributes.set(anchor, saved);
      anchor.setAttribute(name, after);
    });
    cleanAnchorLabel(anchor, (node, after) => {
      texts.set(node, { before: node.data, after });
      node.data = after;
    });
  };
  onElements(ctx, LINKS, update, ['href', 'aria-label', 'title'], true);
  ctx.onCleanup(() => {
    // 只撤销最后一次仍与页面相符的改动。流式重绘或另一个扩展随后写入的内容归它们所有。
    for (const anchor of ctx.doc.querySelectorAll(LINKS)) {
      for (const [name, change] of attributes.get(anchor) ?? []) {
        if (anchor.getAttribute(name) === change.after) anchor.setAttribute(name, change.before);
      }
      const walker = ctx.doc.createTreeWalker(anchor, 4);
      for (
        let node = walker.nextNode() as Text | null;
        node;
        node = walker.nextNode() as Text | null
      ) {
        const change = texts.get(node);
        if (change && node.data === change.after) node.data = change.before;
      }
    }
  });
  return update;
}
