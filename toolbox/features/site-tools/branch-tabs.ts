import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { openChildTab } from '../../core/gm.ts';
import { turns, turnKey } from '../../site/page.ts';
import {
  branchAt,
  hasNativeDialog,
  nextBranchAction,
  type BranchPoint,
} from '../../site/tools/branch-menu.ts';
import { branchLocator } from '../../site/tools/branch-location.ts';
import { prepareBranch, takeBranch } from './branch-transfer.ts';
import { branchProgress } from './branch-progress.ts';

/** 原生菜单可能先挂载按钮再绑定事件。允许重试打开菜单，把最终的创建留给上层单次执行。 */
function availableBranchAction(doc: Document, point: BranchPoint, historyLoaded: () => void) {
  const locate = branchLocator(doc, point, historyLoaded);
  let lastStep: string | null = null;
  let lastOpen = 0;
  let lastControl: HTMLButtonElement | null = null;
  return () => {
    const button = locate();
    const action = button && nextBranchAction(button);
    if (
      !action ||
      (button === lastControl && action.step === lastStep && Date.now() - lastOpen < 650)
    )
      return null;
    lastStep = action.step;
    lastControl = button;
    lastOpen = Date.now();
    return action;
  };
}

/** 分支先在目标标签成为官网本地草稿。直接打开结果网址会回首页，因此在目标标签执行一次原生菜单动作。 */
function replay(ctx: FeatureContext, point: BranchPoint, source: string): void {
  const { doc, win } = ctx;
  let expires = Date.now() + 30_000;
  // 加载了更早的一页代表仍在前进，长对话的总加载时间可以超过一次无响应的等待期限。
  const nextAction = availableBranchAction(doc, point, () => {
    expires = Date.now() + 30_000;
  });
  let timer: number | undefined;
  let dispatched = false;
  let stopped = false;
  const clearProgress = branchProgress(ctx, () => {
    if (dispatched) return;
    finish();
    ctx.notify(tr('已取消分支，此标签显示原对话。'));
  });
  function finish() {
    stopped = true;
    win.clearTimeout(timer);
    clearProgress();
  }
  ctx.onCleanup(finish);
  function tick() {
    if (ctx.signal.aborted || stopped) return finish();
    const moved = win.location.pathname !== source;
    if (dispatched && moved && turns(doc).some((turn) => turnKey(turn) === point.turn)) {
      ctx.diagnose(tr('对话分支'), true, tr('已从原回复在新标签打开分支。'));
      return finish();
    }
    if (!dispatched && moved) return finish();
    if (hasNativeDialog(doc)) {
      if (dispatched) return finish();
      // 用户在新标签解锁或登录时由官网接管，等弹窗关闭再定位回复。
      expires = Date.now() + 30_000;
      timer = win.setTimeout(run, 400);
      return;
    }
    if (Date.now() >= expires) {
      const reason = dispatched
        ? tr('已点选官网分支，请查看此标签里的官网提示。')
        : tr('未能定位到这条回复的分支菜单，原对话仍在原标签。');
      ctx.diagnose(tr('对话分支'), false, reason);
      ctx.notify(reason);
      return finish();
    }
    if (!dispatched) {
      const action = nextAction();
      if (action) {
        // 在执行前锁定。弹窗、权限确认或慢回执都不能导致第二次 Fork。
        dispatched = action.step === 'fork';
        if (dispatched) expires = Date.now() + 8000;
        action.run();
      }
    }
    timer = win.setTimeout(run, dispatched ? 200 : 100);
  }
  function run() {
    try {
      tick();
    } catch {
      finish();
      ctx.report(tr('对话分支'), tr('无法操作这条回复的官网分支菜单。'));
      ctx.notify(tr('打开分支时官网控件发生变化，原对话仍在原标签。'));
    }
  }
  run();
}

function bindBranchMenu(ctx: FeatureContext): void {
  const { doc, win, signal } = ctx;
  function activate(event: KeyboardEvent | MouseEvent) {
    if (!event.isTrusted || event.defaultPrevented) return;
    if (
      event instanceof win.KeyboardEvent &&
      (event.isComposing || !['Enter', ' '].includes(event.key))
    )
      return;
    if (event instanceof win.MouseEvent && event.button !== 0) return;
    const source = branchAt(doc, event.target);
    if (!source) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event instanceof win.KeyboardEvent && event.repeat) return;
    if (doc.querySelector('[data-toolbox-branch-progress]')) return;
    let handoff: ReturnType<typeof prepareBranch> | undefined;
    try {
      handoff = prepareBranch(win, source.point);
      openChildTab(win, handoff.url);
    } catch (error) {
      handoff?.discard();
      ctx.notify(error instanceof Error ? error.message : tr('无法在新标签打开分支。'));
      return;
    }
    source.close();
  }
  doc.addEventListener('click', activate, { capture: true, signal });
  doc.addEventListener('keydown', activate, { capture: true, signal });
}

const fork: Feature = {
  id: 'branch-tabs',
  name: tr('在新标签打开对话分支'),
  description: tr('点回复菜单里的 Branch in new chat，分支在新标签打开，原对话留在原处。'),
  start(ctx) {
    bindBranchMenu(ctx);
    const path = ctx.win.location.pathname;
    void takeBranch(ctx.win)
      .then((point) => {
        if (point && !ctx.signal.aborted && ctx.win.location.pathname === path)
          replay(ctx, point, path);
      })
      .catch(() => ctx.report(tr('对话分支'), tr('无法读取新标签的分支信息。')));
  },
};
export default fork;
