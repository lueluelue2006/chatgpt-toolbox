import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { SEARCH_FILTER_MOUNT, searchFilters } from '../../site/tools/global-search.ts';
import { onElements } from './observe.ts';

const search: Feature = {
  id: 'search-default-chats',
  name: tr('搜索默认选聊天'),
  description: tr('打开官网全局搜索后默认查找聊天，本次搜索可随时改选全部或其他分类。'),
  start(ctx) {
    const handled = new WeakSet<Element>();
    const composing = new WeakSet<Element>();
    const apply = (element: Element) => {
      if (element.matches('[role="dialog"][data-state="closed"]')) {
        handled.delete(element);
        return;
      }
      const dialog = element.closest('[role="dialog"]');
      if (!dialog || handled.has(dialog)) return;
      const filters = searchFilters(element);
      if (!filters || composing.has(filters.input)) return;
      // 先记下本次打开，再触发官网选择。结果流入、继续打字或手动点 All 都不会抢回。
      handled.add(dialog);
      if (filters.selected === filters.all) filters.chats.click();
    };
    onElements(ctx, SEARCH_FILTER_MOUNT, apply, [
      'data-state',
      'aria-selected',
      'disabled',
      'aria-disabled',
    ]);
    const capture = { capture: true, signal: ctx.signal };
    ctx.doc.addEventListener(
      'compositionstart',
      (e) => {
        if (e.target instanceof ctx.win.HTMLInputElement) composing.add(e.target);
      },
      capture,
    );
    ctx.doc.addEventListener(
      'compositionend',
      (e) => {
        const input = e.target;
        if (!(input instanceof ctx.win.HTMLInputElement) || !composing.delete(input)) return;
        // 在候选词提交后再切换分类，让官网先收完最后一次输入事件。
        ctx.win.queueMicrotask(() => {
          if (!ctx.signal.aborted && input.isConnected) apply(input);
        });
      },
      capture,
    );
    ctx.doc.addEventListener(
      'click',
      (e) => {
        const tab = e.target instanceof ctx.win.Element ? e.target.closest('[role="tab"]') : null;
        if (!tab) return;
        const filters = searchFilters(tab);
        if (filters?.list.contains(tab)) handled.add(filters.dialog);
      },
      capture,
    );
  },
};
export default search;
