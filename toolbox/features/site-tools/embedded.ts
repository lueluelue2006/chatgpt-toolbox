import { tr } from '../../core/i18n.ts';
import css from './tool-cards.css';
import type { Feature } from '../../core/feature.ts';
import { EMBED, sizedToolCard, toolCardBox } from '../../site/tools/embedded.ts';
import { style } from './observe.ts';

export const toolCards: Feature = {
  id: 'tool-card-paint',
  name: tr('屏幕外内容不占性能'),
  description: tr('滚出屏幕的工具卡片暂停绘制，长对话滚动更顺。滚回来时自动恢复。'),
  start(ctx) {
    style(ctx, css);
    const cards = new Map<Element, { box: HTMLElement; stop(): void }>();
    function track(frame: Element) {
      const box = toolCardBox(frame);
      if (!box || cards.has(frame)) return;
      const clear = () => {
        box.removeAttribute('data-gptweb-tool-card');
        box.style.removeProperty('--gptweb-card-height');
      };
      const update = () => {
        const card = sizedToolCard(frame);
        if (!card || card.box !== box) {
          if (box.hasAttribute('data-gptweb-tool-card')) clear();
          return;
        }
        const height = card.height + 'px';
        if (box.style.getPropertyValue('--gptweb-card-height') !== height)
          box.style.setProperty('--gptweb-card-height', height);
        if (!box.hasAttribute('data-gptweb-tool-card'))
          box.setAttribute('data-gptweb-tool-card', '');
      };
      // 录音、虚拟列表和动画也会频繁改 style。只订阅工具卡及其直接容器的大小。
      const size = new ctx.win.MutationObserver(update);
      size.observe(box, { attributes: true, attributeFilter: ['style'], childList: true });
      size.observe(frame, { attributes: true, attributeFilter: ['style'] });
      cards.set(frame, {
        box,
        stop() {
          size.disconnect();
          clear();
        },
      });
      update();
    }
    const discover = (root: Element | Document) => {
      if (root.nodeType === 1 && (root as Element).matches(EMBED)) track(root as Element);
      for (const frame of root.querySelectorAll(EMBED)) track(frame);
    };
    const tree = new ctx.win.MutationObserver((changes) => {
      // 虚拟列表滚出屏幕会卸载整轮。移走或换父节点的卡必须先释放，避免保留旧消息树。
      if (cards.size && changes.some((change) => change.removedNodes.length)) {
        for (const [frame, card] of cards) {
          if (frame.isConnected && toolCardBox(frame) === card.box) continue;
          card.stop();
          cards.delete(frame);
        }
      }
      for (const change of changes)
        for (const added of change.addedNodes)
          if (added.nodeType === 1 && added.isConnected) discover(added as Element);
    });
    tree.observe(ctx.doc, { childList: true, subtree: true });
    discover(ctx.doc);
    ctx.onCleanup(() => {
      tree.disconnect();
      for (const card of cards.values()) card.stop();
      cards.clear();
    });
  },
};
