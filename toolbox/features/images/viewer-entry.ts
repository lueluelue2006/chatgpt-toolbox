import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { icon } from '../../core/icon.ts';
import { conversationPhotos, imageAtTarget, nativeImageAction } from '../../site/images/photos.ts';
import { openGallery } from './viewer.ts';
import { imageKeyFields } from './keys.ts';
import css from './viewer-entry.css';

type Open = (target?: HTMLImageElement) => void;
const galleries = new WeakMap<Document, Open>();
/** 更小的缩略图放不下按钮，点开官网预览后再看。 */
const ROOM = 120;

/** 从设置面板打开时，document.activeElement 是 Shadow DOM 宿主，实际键盘焦点在其内部按钮。 */
function focusedControl(ctx: FeatureContext): HTMLElement | null {
  let active = ctx.doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active instanceof ctx.win.HTMLElement ? active : null;
}

/** 点图片仍打开官网的编辑预览。鼠标移到图片上时，右上角出现“全屏查看”。 */
function hoverButton(ctx: FeatureContext, open: Open): () => void {
  const { doc, win, signal } = ctx;
  const host = doc.createElement('div');
  host.setAttribute('data-toolbox-ui', 'image-viewer-entry');
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = css;
  const button = doc.createElement('button');
  button.type = 'button';
  button.title = tr('全屏查看图片');
  button.setAttribute('aria-label', button.title);
  button.append(icon(doc, 'M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6'));
  root.append(style, button);
  let image: HTMLImageElement | null = null;
  const hide = () => {
    host.remove();
    image = null;
  };
  doc.addEventListener(
    'pointerover',
    ({ target }) => {
      if (!(target instanceof win.Element) || target === host) return;
      // 生成图上盖着渐变层和官网按钮，鼠标停在这些元素上也算停在图片上。
      const tile = target.closest('[data-web-image-tile]');
      const img = imageAtTarget(doc, tile?.querySelector('img') ?? target);
      const box = img?.getBoundingClientRect();
      if (!img || !box || box.width < ROOM || box.height < ROOM) {
        hide();
        return;
      }
      image = img;
      host.style.top = `${Math.max(64, box.top + 10)}px`;
      host.style.left = `${Math.min(box.right, win.innerWidth) - 42}px`;
      if (!host.isConnected) doc.body.append(host);
    },
    { signal },
  );
  button.addEventListener(
    'click',
    () => {
      const selected = image;
      hide();
      if (selected) open(selected);
    },
    { signal },
  );
  doc.addEventListener('scroll', hide, { capture: true, passive: true, signal });
  win.addEventListener('resize', hide, { signal });
  return hide;
}

export const viewerFeature: Feature = {
  id: 'image-viewer',
  name: tr('图片查看器'),
  fields: imageKeyFields,
  description: tr(
    '鼠标移到对话里的图片上，右上角出现全屏查看按钮，可以缩放、拖动和翻看本页其他图片。点图片本身仍打开官网的编辑界面。',
  ),
  actions: [
    {
      id: 'images',
      label: tr('查看本页图片'),
      menu: true,
      run: (ctx) => galleries.get(ctx.doc)?.(),
    },
  ],
  start(ctx) {
    ctx.diagnose('images.viewer', null, tr('打开正文中的图片后可检验查看器。'));
    let close: (() => void) | null = null;
    const open: Open = (target) => {
      if (close) return;
      const photos = conversationPhotos(ctx.doc);
      const at = target ? photos.findIndex((photo) => photo.element === target) : 0;
      if (!photos[at]) {
        ctx.notify(tr('当前可见对话中没有找到正文图片。'));
        ctx.diagnose(
          'images.viewer',
          target ? false : null,
          tr('当前可见页未匹配到对应正文图片，识别入口在 site/images/photos.ts。'),
        );
        return;
      }
      const origin = target ? (nativeImageAction(target) ?? target) : focusedControl(ctx);
      close = openGallery(ctx, photos, at, origin, () => {
        close = null;
      });
    };
    galleries.set(ctx.doc, open);
    const hide = hoverButton(ctx, open);
    ctx.doc.addEventListener(
      'click',
      (e) => {
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.ctrlKey ||
          e.altKey ||
          e.shiftKey ||
          e.metaKey
        )
          return;
        if (!(e.target instanceof ctx.win.Element)) return;
        const img = imageAtTarget(ctx.doc, e.target);
        if (!img || nativeImageAction(img)) return;
        e.preventDefault();
        open(img);
      },
      { signal: ctx.signal },
    );
    return () => {
      hide();
      close?.();
      galleries.delete(ctx.doc);
    };
  },
};
