import assert from 'node:assert/strict';
import test from 'node:test';
import { boundView, fitImage, resetView, zoomAt } from './viewport.ts';

const viewport = { width: 500, height: 300 };

test('小图按原始像素开始展示，大图完整等比放进窗口', () => {
  assert.deepEqual(fitImage({ width: 250, height: 100 }, viewport), { width: 250, height: 100 });
  assert.deepEqual(fitImage({ width: 1000, height: 400 }, viewport), { width: 500, height: 200 });
  assert.deepEqual(fitImage({ width: 1000, height: 2000 }, viewport), { width: 150, height: 300 });
});

test('对光标处放大后保留同一像素，缩回适应窗口时两轴归中', () => {
  const anchor = { x: 50, y: -20 };
  const enlarged = zoomAt(resetView(), 2, anchor, viewport, viewport);
  assert.deepEqual(enlarged, { zoom: 2, x: -50, y: 20 });
  assert.equal((anchor.x - enlarged.x) / enlarged.zoom, anchor.x);
  assert.deepEqual(zoomAt(enlarged, 1, anchor, viewport, viewport), resetView());
});

test('拖到边缘最多看见图片边沿，另一轴小于视窗时仍然居中', () => {
  assert.deepEqual(
    boundView({ zoom: 2, x: -1000, y: -150 }, { width: 500, height: 100 }, viewport),
    { zoom: 2, x: -250, y: 0 },
  );
});

test('连续滚轮事件达到边界后仍可缩回，不会把图片移出可见区域', () => {
  const at = { x: -75, y: 50 };
  const enlarged = zoomAt(resetView(), 1000, at, viewport, viewport);
  assert.equal(enlarged.zoom, 16);
  assert.equal(zoomAt(enlarged, 0.0001, at, viewport, viewport).zoom, 0.25);
});
