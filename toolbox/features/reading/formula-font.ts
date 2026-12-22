import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { errorText } from '../../core/journal.ts';
import { FORMULA_FAMILY as family, handwrittenFormula } from '../../site/formula-style.ts';
import { addStyle } from './appearance.ts';
import blackboard from './formula-fonts/blackboard.woff2';
import mainBold from './formula-fonts/main-bold.woff2';
import mainRegular from './formula-fonts/main-regular.woff2';
import mathBold from './formula-fonts/math-bold.woff2';
import mathRegular from './formula-fonts/math-regular.woff2';
import size1 from './formula-fonts/size1.woff2';
import size2 from './formula-fonts/size2.woff2';
import size3 from './formula-fonts/size3.woff2';
import size4 from './formula-fonts/size4.woff2';

// math 两个登记成 italic：KaTeX 给变量字母写了 font-style:italic，登记成正体的话浏览器会再把它压斜一次。
const FONTS: readonly (readonly [name: string, base64: string, look?: FontFaceDescriptors])[] = [
  [family.main, mainRegular],
  [family.main, mainBold, { weight: '700' }],
  [family.math, mathRegular, { style: 'italic' }],
  [family.math, mathBold, { style: 'italic', weight: '700' }],
  [family.blackboard, blackboard],
  [family.size1, size1],
  [family.size2, size2],
  [family.size3, size3],
  [family.size4, size4],
];

const bytes = (base64: string) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

/** 字体随脚本一起带着，直接交给浏览器，不经过网址，官网的内容安全策略管不到，也不用联网。 */
async function apply(ctx: FeatureContext): Promise<void> {
  const { win, doc, signal } = ctx;
  const faces = FONTS.map(([name, data, look]) => new win.FontFace(name, bytes(data), look));
  await Promise.all(faces.map((face) => face.load()));
  if (signal.aborted) return;
  // 全部可用后才换样式。缺一个就整体保持官网字体，不会出现一半手写一半印刷的公式。
  for (const face of faces) doc.fonts.add(face);
  ctx.onCleanup(() => {
    for (const face of faces) doc.fonts.delete(face);
  });
  addStyle(ctx, handwrittenFormula);
}

const formulaFont: Feature = {
  id: 'handwritten-formula',
  name: tr('公式手写体'),
  description: tr(
    '普通对话里的数学公式换成 CuteNote 手写字形，正文、代码和 Dot 不变。少数字体里没有的符号仍用官网字形。',
  ),
  start(ctx) {
    // 解压字体要占用主线程几毫秒，等页面空下来再做。对话内容要联网取，通常比这晚出现。
    const idle = ctx.win.requestIdleCallback(
      () => {
        apply(ctx).catch((error: unknown) => ctx.report(tr('公式手写体'), errorText(error)));
      },
      { timeout: 1000 },
    );
    ctx.onCleanup(() => ctx.win.cancelIdleCallback(idle));
  },
};
export default formulaFont;
