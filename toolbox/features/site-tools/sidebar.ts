import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { onRouteChange } from '../../site/route.ts';
import {
  collapseSidebar,
  isSidebarToggle,
  RAIL_BLANK,
  SIDEBAR_MOUNT,
  SIDEBAR_STATE_ATTRIBUTE,
} from '../../site/tools/sidebar.ts';
import { onElements, style } from './observe.ts';
import { installLockedEntry } from './locked-entry.ts';

const RETRY_MS = 250;
/** 网页很久没加载好时放弃，不在用户已经开始操作以后突然收起。 */
const MAX_TRIES = 40;

const sidebar: Feature = {
  id: 'sidebar-navigation',
  name: tr('侧栏默认收起'),
  description: tr(
    '打开网页或回到首页时收起侧栏，误点左边图标列的空白处也不会展开。点最上面的图标展开后会一直保持。',
  ),
  start(ctx) {
    const { doc, win, signal } = ctx;
    installLockedEntry(ctx);
    // 只挡鼠标，键盘仍能用 Tab 选中它来展开。
    style(ctx, `${RAIL_BLANK} { pointer-events: none !important; }`);
    let tries = MAX_TRIES;
    let timer: number | null = null;
    let path = win.location.pathname;
    const attempt = () => {
      if (timer !== null) win.clearTimeout(timer);
      timer = null;
      if (signal.aborted || tries <= 0) return;
      tries = collapseSidebar(doc) ? 0 : tries - 1;
      if (tries > 0) timer = win.setTimeout(attempt, RETRY_MS);
    };
    onElements(ctx, SIDEBAR_MOUNT, () => tries > 0 && attempt(), [SIDEBAR_STATE_ATTRIBUTE]);
    win.addEventListener(
      'click',
      (event) => {
        // 用户亲手开关以后，本次不再干预。
        if (event.isTrusted && isSidebarToggle(doc, event.target)) tries = 0;
      },
      { capture: true, signal },
    );
    onRouteChange(win, signal, () => {
      const previous = path;
      path = win.location.pathname;
      if (path !== '/' || previous === '/') return;
      tries = MAX_TRIES;
      attempt();
    });
    ctx.onCleanup(() => {
      if (timer !== null) win.clearTimeout(timer);
    });
  },
};

export default sidebar;
