import { viewportFor } from '../../site/navigation.ts';
import type { Catalog } from './catalog.ts';
import type { Destination } from './records.ts';

/**
 * 官网只挂载屏幕附近的消息，要跳到的那条多半还不在页面上。先按离末尾的距离估一个位置；
 * 未测量过的消息高度是官网估的，可能差出几屏，再按目录顺序从两头夹逼。
 *
 * 返回下一步该滚到哪里。null 表示等官网把当前位置的消息挂出来，unknown 表示目录里没有这一条。
 */
export function seeker(
  catalog: Catalog,
  target: Destination,
): (host: HTMLElement) => number | null | 'unknown' {
  let started = false;
  let low = 0;
  let high = Infinity;
  let waits = 0;
  return (host) => {
    const known = catalog.known(target);
    if (!started) {
      started = true;
      const below = known?.below ?? target.below;
      if (below !== undefined) return host.scrollHeight - below;
    }
    const index = known ? catalog.order.indexOf(known.key) : -1;
    // 从别的对话跳来的图钉先等几次，官网可能正在载入。
    if (index < 0) return ++waits > 12 ? 'unknown' : null;
    const first = catalog.mounted[0];
    const last = catalog.mounted[catalog.mounted.length - 1];
    if (!first || !last) return null;
    const { top, bottom } = viewportFor(host);
    // 刚滚动完，页面上还是旧位置的消息，这时不能拿来判断方向。
    if (
      first.element.getBoundingClientRect().top > bottom ||
      last.element.getBoundingClientRect().bottom < top
    )
      return null;
    if (index < catalog.order.indexOf(first.key)) high = host.scrollTop;
    else if (index > catalog.order.indexOf(last.key)) low = host.scrollTop;
    else return null;
    const limit = host.scrollHeight - host.clientHeight;
    if (Math.min(high, limit) - low < 4) {
      low = 0;
      high = limit;
    }
    return (low + Math.min(high, limit)) / 2;
  };
}
