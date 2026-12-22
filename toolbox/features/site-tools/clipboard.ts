import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { CODE_OR_EDITOR, LINKS } from '../../site/tools/messages.ts';
import { cleanMessageText, cleanUrl } from './clean-urls.ts';
import { cleanAnchorLabel, cleanLinkAttributes } from './link-labels.ts';
import { matchesPreviewUrl } from './tracking-parameters.ts';

export function cleanHtmlContent(doc: Document, root: HTMLElement | DocumentFragment): boolean {
  let changed = false;
  for (const node of root.querySelectorAll(LINKS)) {
    if (node.closest(CODE_OR_EDITOR)) continue;
    cleanLinkAttributes(node, (name, _old, next) => {
      node.setAttribute(name, next);
      changed = true;
    });
    cleanAnchorLabel(node, (part, next) => {
      part.data = next;
      changed = true;
    });
  }
  const walker = doc.createTreeWalker(root, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest(CODE_OR_EDITOR)) continue;
    const old = node.nodeValue ?? '';
    const next = cleanMessageText(old);
    if (old !== next) {
      node.nodeValue = next;
      changed = true;
    }
  }
  return changed;
}

export interface CopyAction {
  kind: 'message' | 'link';
  /** 无障碍名只有 Copy 时，必须与预览里的地址相符，才能改动此次剪贴板数据。 */
  expectedHref?: string;
}

export function cleanHtml(doc: Document, html: string, expectedHref?: string): string {
  const template = doc.createElement('template');
  // template 从不挂进页面。若网站限制 HTML 解析，保留富文本原样，纯文本格式仍独立清理。
  try {
    template.innerHTML = html;
  } catch {
    return html;
  }
  if (
    expectedHref &&
    !matchesPreviewUrl(template.content.textContent ?? '', expectedHref) &&
    ![...template.content.querySelectorAll(LINKS)].some((link) =>
      matchesPreviewUrl(link.getAttribute('href') ?? '', expectedHref),
    )
  )
    return html;
  return cleanHtmlContent(doc, template.content) ? template.innerHTML : html;
}

export function cleanCopiedText(value: string, action: CopyAction): string {
  if (action.expectedHref && !matchesPreviewUrl(value, action.expectedHref)) return value;
  if (action.kind === 'link') {
    const raw = value.trim();
    const next = cleanUrl(raw);
    if (next !== raw) return value.replace(raw, () => next);
  }
  return cleanMessageText(value);
}

/** 拖放或富文本复制可附带 URI 列表；以井号开头的注释和原来的换行属于这个格式。 */
export function cleanUriList(value: string, action: CopyAction): string {
  return value.replace(/^[^\r\n]+/gmu, (line) =>
    line.startsWith('#') ? line : cleanCopiedText(line, action),
  );
}

/** 只接一次原生“复制消息/链接”触发的写入。既不读系统剪贴板，也不改输入框的复制。 */
export function copyWrites(
  ctx: FeatureContext,
  pending: () => CopyAction | null,
  done: (action: CopyAction) => void,
): void {
  const clipboard = ctx.win.navigator.clipboard;
  if (!clipboard) return;
  const writeText = clipboard.writeText;
  if (writeText) {
    replace(ctx, clipboard, 'writeText', function (this: Clipboard, value: string) {
      const action = pending();
      if (!action) return writeText.call(this, value);
      // Clipboard API 被拒绝时，官网可继续用 execCommand 完成同一次复制。
      return writeText.call(this, cleanCopiedText(value, action)).then(() => done(action));
    });
  }
  const write = clipboard.write;
  if (!write || !ctx.win.ClipboardItem) return;
  replace(ctx, clipboard, 'write', function (this: Clipboard, items: ClipboardItem[]) {
    const action = pending();
    if (!action) return write.call(this, items);
    const transformed = items.map((item) => {
      const editable = (type: string) =>
        ['text/plain', 'text/html', 'text/uri-list'].includes(type);
      if (!item.types.some(editable)) return item;
      const data: Record<string, Promise<Blob>> = {};
      for (const type of item.types) {
        // 立即把 promises 交给原生 write，以保留此次点击的浏览器激活状态。
        data[type] = item.getType(type).then(async (blob) => {
          if (!editable(type)) return blob;
          const original = await blob.text();
          const next =
            type === 'text/html'
              ? cleanHtml(ctx.doc, original, action.expectedHref)
              : type === 'text/uri-list'
                ? cleanUriList(original, action)
                : cleanCopiedText(original, action);
          return next === original ? blob : new ctx.win.Blob([next], { type: blob.type || type });
        });
      }
      return new ctx.win.ClipboardItem(data, { presentationStyle: item.presentationStyle });
    });
    return write.call(this, transformed).then(() => done(action));
  });
}

/** 官网和其他扩展也可更换原生方法。卸载只撤去本功能当初安装且仍在用的那一层。 */
export function replace<T extends object, K extends keyof T>(
  ctx: FeatureContext,
  host: T,
  key: K,
  method: T[K],
): void {
  const prior = Object.getOwnPropertyDescriptor(host, key);
  if (!Reflect.defineProperty(host, key, { configurable: true, writable: true, value: method })) {
    ctx.diagnose(
      tr('消息复制与打开'),
      false,
      tr('浏览器限制了 {0} 的替换，普通链接仍按官网处理', String(key)),
    );
    return;
  }
  ctx.onCleanup(() => {
    if (host[key] !== method) return;
    if (prior) Reflect.defineProperty(host, key, prior);
    else Reflect.deleteProperty(host, key);
  });
}
