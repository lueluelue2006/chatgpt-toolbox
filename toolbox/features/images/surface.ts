import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import type { Photo } from '../../site/images/photos.ts';
import type { createGalleryDialog } from './dialog.ts';
import { connectGestures } from './gestures.ts';
import {
  boundView,
  covers,
  fitImage,
  resetView,
  zoomAt,
  type Point,
  type Size,
} from './viewport.ts';

type Dialog = ReturnType<typeof createGalleryDialog>;

function originalSize(photo: Photo): Size {
  if (!(photo.width > 0 && photo.height > 0)) return { width: 0, height: 0 };
  // 带 w 描述符的响应式图片，其 naturalWidth 是浏览器校正过的 CSS 宽度。
  // 用官网声明的最大像素宽作缩放基准，避免切高清源时再放大一次。
  const widths = Array.from(photo.srcset.matchAll(/\s(\d+)w(?:\s*,|\s*$)/gu), (match) =>
    Number(match[1]),
  );
  const width = Math.max(photo.width, ...widths);
  return { width, height: (width * photo.height) / photo.width };
}

function watchLoading(ctx: FeatureContext, ui: Dialog, signal: AbortSignal, loaded: () => void) {
  ui.image.addEventListener('load', loaded, { signal });
  ui.image.addEventListener(
    'error',
    () => {
      ui.notice.textContent = tr('图片地址已失效或暂时无法读取。');
      ctx.diagnose(
        'images.viewer',
        false,
        tr('正文图片地址未能加载，请检查 site/images/photos.ts 的图片来源。'),
      );
    },
    { signal },
  );
}

export function connectSurface(
  ctx: FeatureContext,
  ui: Dialog,
  signal: AbortSignal,
  close: () => void,
) {
  let view = resetView();
  let natural: Size = { width: 0, height: 0 };
  let viewport: Size = { width: 0, height: 0 };
  let base: Size = { width: 0, height: 0 };
  function draw() {
    view = boundView(view, base, viewport);
    // 官网通过 srcset 为同一张图提供不同清晰度时，让浏览器根据当前显示尺寸挑选合适的版本。
    if (ui.image.srcset && base.width > 0) {
      const sizes = `${Math.ceil(base.width * view.zoom)}px`;
      if (sizes !== ui.image.sizes) ui.image.sizes = sizes;
    }
    ui.image.style.width = `${base.width}px`;
    ui.image.style.height = `${base.height}px`;
    ui.image.style.transform = `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
    ui.factor.value = `${Math.round(view.zoom * 100)}%`;
    ui.stage.classList.toggle('zoomed', view.zoom > 1);
  }
  function measure() {
    viewport = { width: ui.stage.clientWidth, height: ui.stage.clientHeight };
    base = fitImage(natural, viewport);
    draw();
  }
  const controls = {
    /** 适应窗口时没有可平移的余地，方向键改用来翻页。 */
    get fitted() {
      return view.zoom <= 1;
    },
    pan(dx: number, dy: number) {
      view = { ...view, x: view.x + dx, y: view.y + dy };
      draw();
    },
    scale(factor: number, around: Point = { x: 0, y: 0 }) {
      view = zoomAt(view, view.zoom * factor, around, base, viewport);
      draw();
    },
    reset() {
      view = resetView();
      draw();
    },
    /** 双击在“适应窗口”和“看细节”之间来回切换。 */
    toggle(around: Point) {
      view = view.zoom === 1 ? zoomAt(view, 2.5, around, base, viewport) : resetView();
      draw();
    },
    select(photo: Photo) {
      view = resetView();
      natural = originalSize(photo);
      ui.notice.textContent = tr('正在载入图片…');
      ui.image.alt = photo.alt;
      ui.image.removeAttribute('srcset');
      ui.image.removeAttribute('sizes');
      // 保留官网已交付的图像 URL 与像素。转换成 canvas 会损失动图和部分色彩信息。
      ui.image.src = photo.src;
      if (photo.srcset) ui.image.srcset = photo.srcset;
      measure();
      if (ui.image.complete && ui.image.naturalWidth > 0) loaded();
    },
  };
  function loaded() {
    if (!ui.image.srcset || !(natural.width > 0 && natural.height > 0)) {
      natural = { width: ui.image.naturalWidth, height: ui.image.naturalHeight };
    }
    ui.notice.textContent = '';
    ctx.diagnose('images.viewer', true, tr('原图已载入，可使用滚轮、拖动和键盘查看。'));
    measure();
  }
  watchLoading(ctx, ui, signal, loaded);
  const observer = new ctx.win.ResizeObserver(measure);
  observer.observe(ui.stage);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  connectGestures(ui.stage, controls, signal, ({ x, y }) => {
    // 点图片以外的空白处关闭，和官网的弹窗一致。
    if (!covers(view, base, { x, y })) close();
  });
  return controls;
}
