/**
 * 工具箱只有这一套颜色，所有界面都从这里取，不在各自的样式里另配。
 *
 * 用户看图挑定的（2026-12）：
 * - 浅色：自己的消息淡粉，发送键紫，回答里的加粗紫。
 * - 深色：气泡保持官网的灰，发送键和加粗都是亮绿 #4ade80。
 * 深色里试过把气泡染成半深不浅的粉、紫、蓝、青，用户都说难看：黑底上大块的中间色发闷发脏。
 * 更早试过整套蓝绿，用户说像恐怖片。以后要动颜色，先给用户看图，点头了再装。
 * 每项依次是浅色主题和深色主题的值。
 */
export const PALETTE = {
  /** 强调用的文字、图标、描边。浅色比按钮深一档，当文字也够清楚。 */
  accent: ['#7849d1', '#4ade80'],
  /** 按钮底色和上面的图标。 */
  action: ['#8952ee', '#4ade80'],
  'on-action': ['#ffffff', '#0d0d0d'],
  /** 自己的消息、选中标签这类大块底色和上面的文字。深色就是官网气泡的灰。 */
  tint: ['#fde7f0', '#303030'],
  'on-tint': ['#0d0d0d', '#ececec'],
  /** 当前条目，比 tint 重一档。 */
  'tint-strong': ['#f9d0e2', '#454545'],
  /** 回答里的加粗重点。 */
  key: ['#831bb1', '#4ade80'],
  /** 在自己的消息里选中文字。浅色是用户点名喜欢的不透明浅蓝配黑字；试过深蓝白字，用户嫌难看。 */
  select: ['#adc6f0', '#34609c'],
  'on-select': ['#0d0d0d', '#ffffff'],
  surface: ['#ffffff', '#212121'],
  ink: ['#0d0d0d', '#ececec'],
  muted: ['#6b6b6b', '#a3a3a3'],
  line: ['#e5e5e5', '#3a3a3a'],
} as const satisfies Record<string, readonly [light: string, dark: string]>;

/** 相对亮度，0 是黑，1 是白。 */
export function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 写成 --cgt-* 变量挂在根元素上。变量会继承进各个 Shadow DOM，明暗由官网的 color-scheme 决定。 */
export function installTheme(doc: Document, own: (cleanup: () => void) => void): void {
  const style = doc.createElement('style');
  style.dataset.toolboxUi = 'theme';
  const rules = Object.entries(PALETTE).map(
    ([name, [light, dark]]) => `--cgt-${name}:light-dark(${light},${dark});`,
  );
  style.textContent = `:root{${rules.join('')}}`;
  (doc.head ?? doc.documentElement).append(style);
  own(() => style.remove());
}
