import { tr } from '../../core/i18n.ts';
import css from './dots.css';
import type { Feature } from '../../core/feature.ts';
import {
  activeDotProfile,
  DOT_PROFILE,
  dotDock,
  dotIsBusy,
  dotLayout,
} from '../../site/tools/dots.ts';
import { onRouteChange } from '../../site/route.ts';
import { onElements, style } from './observe.ts';

const DOCK = 'data-cgt-dot-dock';
const BUSY = 'data-cgt-dot-busy';

const dots: Feature = {
  id: 'dots-status',
  name: tr('Dot 头像靠左'),
  description: tr('Dot 的头像默认压在正文中间。改为停在左侧空白处，思考和工作时高亮。'),
  start(ctx) {
    const { win, doc, signal } = ctx;
    style(ctx, css);
    let current: HTMLElement | null = null;
    const refresh = () => {
      if (!current) return;
      const dock = dotDock(doc, current);
      if (!dock) current.removeAttribute(DOCK);
      else if (current.getAttribute(DOCK) !== dock) current.setAttribute(DOCK, dock);
      current.toggleAttribute(BUSY, dotIsBusy(current));
    };
    const status = new win.MutationObserver(refresh);
    const sizes = new win.ResizeObserver(refresh);
    const release = () => {
      status.disconnect();
      sizes.disconnect();
      current?.removeAttribute(DOCK);
      current?.removeAttribute(BUSY);
      current = null;
    };
    const discover = () => {
      const next = activeDotProfile(doc);
      if (next === current) return;
      release();
      if (!next) return;
      current = next;
      status.observe(next, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['aria-busy', 'data-status'],
      });
      for (const area of dotLayout(doc, next)) sizes.observe(area);
      refresh();
    };
    // 输入框可能比头像晚挂载，所以两者出现时都重新认一次。
    onElements(ctx, DOT_PROFILE + ',[data-composer-body]', () => {
      if (current?.isConnected && !current.hasAttribute(DOCK)) release();
      discover();
    });
    onRouteChange(win, signal, discover);
    ctx.onCleanup(release);
  },
};
export default dots;
