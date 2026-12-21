export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** zoom 相对于完整图片适应窗口时的尺寸，offset 使用屏幕像素。 */
export interface View extends Point {
  zoom: number;
}

export const resetView = (): View => ({ zoom: 1, x: 0, y: 0 });

/** 小图初次显示保留原始像素，大图等比缩小。变焦只调整屏幕上的显示尺寸。 */
export function fitImage(image: Size, viewport: Size): Size {
  if (image.width <= 0 || image.height <= 0) return { width: 0, height: 0 };
  const ratio = Math.min(1, viewport.width / image.width, viewport.height / image.height);
  return { width: image.width * ratio, height: image.height * ratio };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** 保留能看见的画幅。图片小于窗口的一轴保持居中，避免拖动后找不到图片。 */
export function boundView(view: View, base: Size, viewport: Size): View {
  const limitX = Math.max(0, (base.width * view.zoom - viewport.width) / 2);
  const limitY = Math.max(0, (base.height * view.zoom - viewport.height) / 2);
  return {
    zoom: view.zoom,
    x: limitX > 0 ? clamp(view.x, -limitX, limitX) : 0,
    y: limitY > 0 ? clamp(view.y, -limitY, limitY) : 0,
  };
}

/** anchor 以视窗中心为原点，缩放前它覆盖的源像素在缩放后仍落在指针下。 */
export function zoomAt(view: View, zoom: number, anchor: Point, base: Size, viewport: Size): View {
  const next = clamp(zoom, 0.25, 16);
  const ratio = next / view.zoom;
  return boundView(
    {
      zoom: next,
      x: anchor.x - (anchor.x - view.x) * ratio,
      y: anchor.y - (anchor.y - view.y) * ratio,
    },
    base,
    viewport,
  );
}

/** point 以视窗中心为原点，判断它是否落在当前显示的图片上。 */
export function covers(view: View, base: Size, point: Point): boolean {
  return (
    Math.abs(point.x - view.x) <= (base.width * view.zoom) / 2 &&
    Math.abs(point.y - view.y) <= (base.height * view.zoom) / 2
  );
}
