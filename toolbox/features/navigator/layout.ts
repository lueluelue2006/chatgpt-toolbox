import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';

function saved(ctx: FeatureContext, key: string): number | null {
  const v = ctx.settings.get<unknown>('navigator.' + key, null);
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function resizeHandles(doc: Document, box: HTMLElement) {
  const grip = doc.createElement('div');
  grip.className = 'resize-grip';
  grip.title = tr('调整导航宽度');
  box.append(grip);
  const corner = doc.createElement('div');
  corner.className = 'resize-corner';
  corner.title = tr('调整导航大小');
  box.append(corner);
  return { grip, corner };
}

/** 面板左上角和宽度。窄轨跟在面板右边，收起时也按这个位置摆放。 */
export interface Spot {
  x: number;
  y: number;
  w: number;
}

/** 面板右侧留给窄轨：4px 间隔、20px 宽、2px 边距。贴近窗口边缘才不会盖住右侧的用户气泡。 */
const DOCK_SPACE = 26;

/** 面板和窄轨共用一个锚点。只在用户真正拖动结束后保存，窗口临时缩小不会覆盖原尺寸。 */
export function installLayout(
  ctx: FeatureContext,
  box: HTMLElement,
  header: HTMLElement,
  onSize: (spot: Spot) => void,
): () => void {
  const { win, doc, signal, settings } = ctx;
  const host = (box.getRootNode() as ShadowRoot).host as HTMLElement;
  let width = saved(ctx, 'width') ?? 168,
    height = saved(ctx, 'height');
  let left = saved(ctx, 'x'),
    top = saved(ctx, 'y') ?? 64;
  const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(lo, hi), Math.max(lo, n));
  const apply = () => {
    const w = clamp(width, 140, win.innerWidth - 48);
    const h = clamp(height ?? Math.min(520, win.innerHeight * 0.7), 120, win.innerHeight - 12);
    const x = clamp(left ?? Infinity, 4, win.innerWidth - w - DOCK_SPACE);
    const y = clamp(top, 4, win.innerHeight - h - 4);
    for (const [key, n] of Object.entries({ x, y, w, h }))
      host.style.setProperty('--nav-' + key, n + 'px');
    onSize({ x, y, w });
  };
  const { grip, corner } = resizeHandles(doc, box);
  function draggable(node: HTMLElement, mode: 'move' | 'width' | 'size') {
    let start: { id: number; x: number; y: number; box: DOMRect } | null = null;
    node.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || (e.target as Element).closest('button')) return;
        start = { id: e.pointerId, x: e.clientX, y: e.clientY, box: box.getBoundingClientRect() };
        node.setPointerCapture(e.pointerId);
        e.preventDefault();
      },
      { signal },
    );
    node.addEventListener(
      'pointermove',
      (e) => {
        if (start?.id !== e.pointerId) return;
        const dx = e.clientX - start.x,
          dy = e.clientY - start.y;
        if (mode === 'move') {
          left = start.box.left + dx;
          top = start.box.top + dy;
        } else {
          width = clamp(start.box.width - dx, 140, Math.max(140, start.box.right - 4));
          left = start.box.right - width;
          if (mode === 'size') height = start.box.height + dy;
        }
        apply();
      },
      { signal },
    );
    node.addEventListener(
      'lostpointercapture',
      () => {
        if (!start) return;
        const rect = box.getBoundingClientRect();
        settings.set('navigator.x', Math.round(rect.left));
        if (mode === 'move') settings.set('navigator.y', Math.round(rect.top));
        else settings.set('navigator.width', Math.round(rect.width));
        if (mode === 'size') settings.set('navigator.height', Math.round(rect.height));
        start = null;
      },
      { signal },
    );
  }
  draggable(header, 'move');
  draggable(grip, 'width');
  draggable(corner, 'size');
  win.addEventListener('resize', apply, { signal });
  apply();
  return apply;
}
