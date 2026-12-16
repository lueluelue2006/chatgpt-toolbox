import type { FeatureContext } from '../../core/feature.ts';
import { isLockNowButton, verifiedLockedProjectPath } from '../../site/input/locked-new-chat.ts';
import { hasLockedPinDialog, isLockedSidebarRow } from '../../site/tools/locked-sidebar.ts';
import { captureActiveIdentity } from '../../storage/account.ts';

/** 访问过加锁聊天并重新锁定后，官网有时在来源页验证成功，又在目的页重开 PIN。
 * 用户点击「立即锁定」，或专用侧栏行打开来源页验证框后，由官网项目页验证一次。
 * 只记当前文档中同一账户实际访问过的项目路径。 */
export function installLockedEntry(ctx: FeatureContext): void {
  const { doc, win, signal } = ctx;
  let seen: { path: string; observedOn: string; sameAccount: () => boolean } | null = null;
  let stopWaiting: (() => void) | null = null;
  const capture = { capture: true, signal };
  let lockedHere = false;
  function remember() {
    const route = doc.location.pathname;
    if (!route.startsWith('/g/g-p-') || (seen?.observedOn === route && seen.sameAccount())) return;
    const path = verifiedLockedProjectPath(doc),
      sameAccount = path && captureActiveIdentity(doc);
    if (path && sameAccount) {
      seen = { path, observedOn: route, sameAccount };
      lockedHere = false;
    }
  }
  function activate(e: MouseEvent | KeyboardEvent) {
    if (!e.isTrusted || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
      return;
    if (
      e instanceof win.KeyboardEvent
        ? (e.key !== 'Enter' && e.key !== ' ') || e.repeat
        : e.button !== 0
    )
      return;
    remember();
    const target = seen;
    if (target && doc.location.pathname === target.path && isLockNowButton(doc, e.target)) {
      lockedHere = true;
      return;
    }
    if (
      !target ||
      !isLockedSidebarRow(doc, e.target) ||
      !target.sameAccount() ||
      doc.location.pathname === target.path ||
      hasLockedPinDialog(doc)
    )
      return;
    // 原生「立即锁定」已返回首页。再次选择侧栏项目时直接进入目标，使来源页
    // 连一个空密码框也不闪现。其他情况先等官网表明是否需要验证，已解锁时保留站内导航。
    if (lockedHere && doc.location.pathname === '/') {
      e.preventDefault();
      e.stopImmediatePropagation();
      win.location.assign(target.path);
      return;
    }
    stopWaiting?.();
    const source = doc.location.href;
    const watch = new win.MutationObserver(() => {
      if (doc.location.href !== source || !target.sameAccount()) return finish();
      if (!hasLockedPinDialog(doc)) return;
      finish();
      win.location.assign(target.path);
    });
    const scope = new win.AbortController();
    const timer = win.setTimeout(finish, 8000);
    function finish() {
      watch.disconnect();
      win.clearTimeout(timer);
      scope.abort();
      stopWaiting = null;
    }
    stopWaiting = finish;
    // 若用户已转去别的操作，不再处理迟到的弹窗。
    for (const event of ['pointerdown', 'beforeinput', 'keydown', 'pagehide'])
      win.addEventListener(event, finish, { capture: true, once: true, signal: scope.signal });
    watch.observe(doc.documentElement, { subtree: true, childList: true });
  }
  win.addEventListener('focusin', remember, capture);
  win.addEventListener('click', activate, capture);
  win.addEventListener('keydown', activate, capture);
  ctx.onCleanup(() => stopWaiting?.());
  remember();
}
