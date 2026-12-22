import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { icon } from '../../core/icon.ts';
import { sketchDialogs } from '../../site/images/sketch-surface.ts';
import css from './sketch.css';

const FULL = 'data-cgt-sketch-full';
const TOGGLE = 'data-cgt-sketch-toggle';
const EXPAND = 'M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6';
const SHRINK = 'M19 11h-6V5M5 13h6v6M13 11l6-6M11 13l-6 6';

export const sketchFeature: Feature = {
  id: 'sketch-fullscreen',
  name: tr('Sketch 绘图全屏'),
  description: tr(
    '官网 Sketch 画板的关闭键旁边多一个按钮，让画板铺满窗口。按 Esc 先还原，再按才关闭。',
  ),
  start(ctx) {
    const { doc, win, signal } = ctx;
    ctx.diagnose('images.sketch', null, tr('打开官网 Sketch 后可检验。'));
    const style = doc.createElement('style');
    style.textContent = css;

    function enhance(dialog: HTMLElement): void {
      if (dialog.querySelector(`[${TOGGLE}]`)) return;
      if (!style.isConnected) (doc.head ?? doc.documentElement).append(style);
      const toggle = doc.createElement('button');
      toggle.type = 'button';
      toggle.setAttribute(TOGGLE, '');
      toggle.setAttribute('data-toolbox-ui', '');
      const render = () => {
        const full = dialog.hasAttribute(FULL);
        toggle.title = full ? tr('还原画板（Esc）') : tr('画板铺满窗口');
        toggle.setAttribute('aria-label', toggle.title);
        toggle.replaceChildren(icon(doc, full ? SHRINK : EXPAND));
      };
      toggle.onclick = () => {
        dialog.toggleAttribute(FULL);
        render();
      };
      render();
      dialog.append(toggle);
      ctx.diagnose('images.sketch', true, tr('已在官网 Sketch 画板上加入铺满按钮。'));
    }

    const observer = new win.MutationObserver((records) => {
      for (const { addedNodes } of records)
        for (const node of addedNodes)
          if (node instanceof win.Element) sketchDialogs(node).forEach(enhance);
    });
    observer.observe(doc, { childList: true, subtree: true });
    sketchDialogs(doc).forEach(enhance);

    win.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || event.isComposing) return;
        const toggle = doc.querySelector<HTMLElement>(`[${FULL}] > [${TOGGLE}]`);
        if (!toggle) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        toggle.click();
      },
      { capture: true, signal },
    );
    return () => {
      observer.disconnect();
      style.remove();
      for (const toggle of doc.querySelectorAll(`[${TOGGLE}]`)) toggle.remove();
      for (const dialog of doc.querySelectorAll(`[${FULL}]`)) dialog.removeAttribute(FULL);
    };
  },
};
