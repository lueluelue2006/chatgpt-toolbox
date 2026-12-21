import assert from 'node:assert/strict';
import { test } from 'node:test';
import { luminance, PALETTE } from './theme.ts';

test('浅色和深色主题里，文字和图标都看得清', () => {
  const contrast = (a: string, b: string) => {
    const [x, y] = [luminance(a), luminance(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  for (const at of [0, 1] as const) {
    const color = (name: keyof typeof PALETTE) => PALETTE[name][at];
    assert.ok(contrast(color('on-tint'), color('tint')) >= 7);
    assert.ok(contrast(color('on-tint'), color('tint-strong')) >= 5.5);
    for (const rank of [1, 2, 3, 4, 5, 6] as const)
      assert.ok(contrast(color('on-rank'), color(`rank-${rank}`)) >= 6);
    assert.ok(contrast(color('key'), color('surface')) >= 4.5);
    assert.ok(contrast(color('accent'), color('surface')) >= 4.5);
    assert.ok(contrast(color('muted'), color('surface')) >= 4.5);
    assert.ok(contrast(color('on-action'), color('accent')) >= 4.5);
    assert.ok(contrast(color('on-select'), color('select')) >= 4.5);
    // 按钮上只有图标，按图标的标准。
    assert.ok(contrast(color('on-action'), color('action')) >= 3);
  }
});
