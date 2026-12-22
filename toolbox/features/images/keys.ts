import { tr } from '../../core/i18n.ts';
import { normalizeShortcuts, shortcutChord } from '../../core/shortcuts.ts';
import type { FeatureContext } from '../../core/feature.ts';
import type { SettingField } from '../../core/options.ts';

const actions = {
  larger: [tr('放大图片'), 'Equal,Shift+Equal,NumpadAdd'],
  smaller: [tr('缩小图片'), 'Minus,Shift+Minus,NumpadSubtract'],
  reset: [tr('图片复位'), 'Digit0,Numpad0,KeyR,Shift+KeyR'],
  left: [tr('图片向左平移'), 'ArrowLeft,Shift+ArrowLeft'],
  right: [tr('图片向右平移'), 'ArrowRight,Shift+ArrowRight'],
  up: [tr('图片向上平移'), 'ArrowUp,Shift+ArrowUp'],
  down: [tr('图片向下平移'), 'ArrowDown,Shift+ArrowDown'],
} as const;
export type ImageKey = keyof typeof actions;
const entries = Object.entries(actions) as [ImageKey, (typeof actions)[ImageKey]][];
export const imageKeyFields: readonly SettingField[] = entries.map(
  ([id, [label, defaultValue]]) => ({
    key: 'image.' + id,
    kind: 'shortcut',
    label,
    defaultValue,
  }),
);

/** 原生键盘有物理 code。部分辅助输入只提供 key，仍可完成查看器的基本操作。 */
function physicalCode(event: KeyboardEvent): string {
  if (event.code) return event.code;
  const named: Record<string, string> = {
    '+': 'Equal',
    '=': 'Equal',
    '-': 'Minus',
    _: 'Minus',
    '0': 'Digit0',
    r: 'KeyR',
    R: 'KeyR',
  };
  return named[event.key] ?? event.key;
}

export function imageKey(ctx: FeatureContext, event: KeyboardEvent): ImageKey | null {
  if (event.isComposing || event.defaultPrevented) return null;
  const pressed = shortcutChord({
    code: physicalCode(event),
    ctrlKey: event.ctrlKey,
    shiftKey: event.shiftKey,
    altKey: event.altKey,
    metaKey: event.metaKey,
  });
  if (!pressed) return null;
  for (const [id, [, fallback]] of entries) {
    const spec = ctx.settings.get('image.' + id, fallback);
    if (typeof spec === 'string' && normalizeShortcuts(spec)?.split(',').includes(pressed))
      return id;
  }
  return null;
}
