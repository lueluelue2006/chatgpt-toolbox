import type { FeatureContext } from '../../core/feature.ts';

/** 只查看新插入的子树；流式回复时文字变化不会导致整页重新枚举。 */
export function onElements(
  ctx: FeatureContext,
  selector: string,
  visit: (el: Element) => void,
  attributes: string[] = [],
  watchContents = false,
): void {
  const scan = (node: Element | Document) => {
    if (node.nodeType === 1 && (node as Element).matches(selector)) visit(node as Element);
    for (const el of node.querySelectorAll(selector)) visit(el);
  };
  const observer = new ctx.win.MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const el = record.target as Element;
        if (el.matches(selector)) visit(el);
      } else {
        if (watchContents) {
          const parent =
            record.target.nodeType === 1 ? (record.target as Element) : record.target.parentElement;
          const owner = parent?.closest(selector);
          if (owner) visit(owner);
        }
        for (const added of record.addedNodes) if (added.nodeType === 1) scan(added as Element);
      }
    }
  });
  observer.observe(ctx.doc, {
    childList: true,
    subtree: true,
    characterData: watchContents,
    ...(attributes.length ? { attributes: true, attributeFilter: attributes } : {}),
  });
  ctx.onCleanup(() => observer.disconnect());
  scan(ctx.doc);
}

export function style(ctx: FeatureContext, css: string): void {
  const sheet = ctx.doc.createElement('style');
  sheet.textContent = css;
  const mount = ctx.doc.head ?? ctx.doc.documentElement;
  if (mount) mount.append(sheet);
  else {
    // document-start 可早于 html 创建，此时直接交给新挂入的文档根。
    const ready = new ctx.win.MutationObserver(() => {
      const root = ctx.doc.head ?? ctx.doc.documentElement;
      if (!root) return;
      ready.disconnect();
      root.append(sheet);
    });
    ready.observe(ctx.doc, { childList: true });
    ctx.onCleanup(() => ready.disconnect());
  }
  ctx.onCleanup(() => sheet.remove());
}
