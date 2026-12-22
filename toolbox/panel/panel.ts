import { locale } from '../core/i18n.ts';
import { openDialog } from './dialog.ts';
import { element } from './dom.ts';
import type { PanelApi } from './model.ts';
import css from './panel.css';

function entrance(win: Window & typeof globalThis) {
  const doc = win.document;
  const holder = element(doc, 'div');
  holder.dataset.toolboxPanelRoot = '';
  holder.dataset.toolboxUi = '';
  holder.lang = locale();
  const root = holder.attachShadow({ mode: 'open' });
  const sheet = new win.CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  const toast = element(doc, 'div', '', 'toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;
  root.append(toast);
  return { holder, root, toast };
}

/** 页面长期只保留入口和通知。设置窗口按需创建，关闭即撤销数据订阅。 */
export function createPanel(win: Window & typeof globalThis, api: PanelApi, signal: AbortSignal) {
  const doc = win.document;
  const { holder, root, toast } = entrance(win);
  let dialog: ReturnType<typeof openDialog> | null = null;
  let requested: 'open' | 'preferences' | null = null;
  let notice = '';
  let timeout: number | undefined;
  const drafts = new Map<string, string>();
  function sync(): void {
    // 油猴运行在 document-start。网页有 body 后再兑现之前的菜单操作与提示。
    if (signal.aborted || !doc.body) return;
    if (!holder.isConnected) doc.body.append(holder);
    if (requested && !dialog) showDialog();
    if (!requested && dialog) dialog.close();
    if (requested === 'preferences' && dialog) {
      dialog.openPreferences();
      requested = 'open';
    }
    if (!notice) return;
    const target = dialog?.status ?? toast;
    target.textContent = notice;
    target.hidden = false;
    notice = '';
    win.clearTimeout(timeout);
    timeout = win.setTimeout(() => {
      toast.hidden = true;
      if (dialog) dialog.status.hidden = true;
    }, 5000);
  }
  function showDialog(): void {
    let active = doc.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    const opener = active instanceof win.HTMLElement ? active : null;
    dialog = openDialog(win, root, api, drafts, () => {
      requested = null;
      dialog = null;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    toast.hidden = true;
  }
  function toggle(): void {
    if (signal.aborted) return;
    requested = requested ? null : 'open';
    sync();
  }
  function openPreferences(): void {
    if (signal.aborted) return;
    requested = 'preferences';
    sync();
  }
  function notify(message: string): void {
    if (signal.aborted || !message) return;
    notice = message;
    sync();
  }
  if (!signal.aborted) {
    if (doc.body) sync();
    else doc.addEventListener('DOMContentLoaded', sync, { once: true, signal });
    signal.addEventListener(
      'abort',
      () => {
        dialog?.close();
        holder.remove();
        win.clearTimeout(timeout);
        drafts.clear();
      },
      { once: true },
    );
  }
  return { toggle, openPreferences, notify };
}
