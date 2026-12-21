import type { Point } from './viewport.ts';

interface Controls {
  pan(dx: number, dy: number): void;
  scale(factor: number, around: Point): void;
  toggle(around: Point): void;
}

/** 鼠标和触屏共用一套屏幕坐标。双指手势既能缩放，也能移动两指中点。 */
export function connectGestures(
  stage: HTMLElement,
  controls: Controls,
  signal: AbortSignal,
  clicked: (at: Point) => void,
): void {
  const tracked = new Map<number, Point>();
  let pressed: Point | null = null;
  const centered = (clientX: number, clientY: number): Point => {
    const box = stage.getBoundingClientRect();
    return { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 };
  };
  stage.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      // 触控板双指捏合以 ctrl + 滚轮送来，每次的位移只有鼠标滚轮的几十分之一。
      const speed = event.ctrlKey ? 80 : 450;
      const factor = Math.exp(-Math.max(-400, Math.min(400, event.deltaY * unit)) / speed);
      controls.scale(factor, centered(event.clientX, event.clientY));
    },
    { signal, passive: false },
  );
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || tracked.size >= 2) return;
      stage.setPointerCapture(event.pointerId);
      const at = centered(event.clientX, event.clientY);
      pressed = tracked.size ? null : at;
      tracked.set(event.pointerId, at);
    },
    { signal },
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      const old = tracked.get(event.pointerId);
      if (!old) return;
      const current = centered(event.clientX, event.clientY);
      if (pressed && Math.hypot(current.x - pressed.x, current.y - pressed.y) > 4) pressed = null;
      const partner = [...tracked.entries()].find(([id]) => id !== event.pointerId)?.[1];
      tracked.set(event.pointerId, current);
      if (!partner) {
        controls.pan(current.x - old.x, current.y - old.y);
        return;
      }
      const from = Math.hypot(partner.x - old.x, partner.y - old.y);
      const to = Math.hypot(partner.x - current.x, partner.y - current.y);
      if (from < 1 || to < 1) return;
      const oldMiddle = { x: (old.x + partner.x) / 2, y: (old.y + partner.y) / 2 };
      controls.scale(to / from, oldMiddle);
      controls.pan((current.x - old.x) / 2, (current.y - old.y) / 2);
    },
    { signal },
  );
  stage.addEventListener('lostpointercapture', (event) => tracked.delete(event.pointerId), {
    signal,
  });
  stage.addEventListener('pointercancel', (event) => tracked.delete(event.pointerId), { signal });
  stage.addEventListener(
    'pointerup',
    (event) => {
      tracked.delete(event.pointerId);
      if (pressed) clicked(pressed);
      pressed = null;
    },
    { signal },
  );
  stage.addEventListener(
    'dblclick',
    (event) => controls.toggle(centered(event.clientX, event.clientY)),
    { signal },
  );
}
