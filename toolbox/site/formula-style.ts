import { DOT_MESSAGES } from './header.ts';

/**
 * 公式手写体的样式。官网用 KaTeX 排公式，这里只换字体名，排版仍由 KaTeX 负责。
 *
 * 每条都把 .katex 写两遍来提高优先级：官网在页面出现公式时才加载 KaTeX 的样式，
 * 排在我们后面，同样优先级会被它盖掉。手写字体没有的字符会自动落到后面的官网字体上。
 */
// 用户只要普通对话用手写体，Dot 里的公式保持官网字体。
const OUTSIDE_DOT = `:not(${DOT_MESSAGES} *)`;
const K = '.katex.katex' + OUTSIDE_DOT;

export const FORMULA_FAMILY = {
  main: 'cgt-formula',
  math: 'cgt-formula-math',
  blackboard: 'cgt-formula-blackboard',
  size1: 'cgt-formula-size1',
  size2: 'cgt-formula-size2',
  size3: 'cgt-formula-size3',
  size4: 'cgt-formula-size4',
} as const;
const F = FORMULA_FAMILY;

const fonts = `
${K} { font-family:${F.main},KaTeX_Main,"Times New Roman",serif; }
${K} :is(.textrm,.mathit,.mathbf,.mainrm) { font-family:${F.main},KaTeX_Main; }
${K} :is(.mathnormal,.boldsymbol) { font-family:${F.math},KaTeX_Math; }
${K} :is(.mathbb,.textbb) { font-family:${F.blackboard},KaTeX_AMS; }
${K} :is(.delimsizing.size1,.delimsizing.mult .delim-size1 > span,.op-symbol.small-op) {
  font-family:${F.size1},KaTeX_Size1;
}
${K} :is(.delimsizing.size2,.op-symbol.large-op) { font-family:${F.size2},KaTeX_Size2; }
${K} .delimsizing.size3 { font-family:${F.size3},KaTeX_Size3; }
${K} :is(.delimsizing.size4,.delimsizing.mult .delim-size4 > span) {
  font-family:${F.size4},KaTeX_Size4;
}`;

// 分数线、根号这些线由 KaTeX 另外画，略加粗才和手写笔画配得上。粗细写在行内样式里，所以要 !important。
const lines = `
${K} :is(.frac-line,.overline-line,.underline-line,.hline) { border-bottom-width:.065em !important; }
${K} .vertical-separator { border-right-width:.06em !important; }
${K} svg path { stroke:currentColor; stroke-width:22px; }`;

// KaTeX 给自己的斜体字母右边留了空，下标再往回收同样的距离。手写体不往右斜，留着会让 MC、V(k) 散开。
// 只处理字母自己的下标，积分号的上下限靠同样的写法错开，不能动。
const spacing = `
${K} .mathnormal[style*="margin-right"] { margin-right:0 !important; }
${K} .mathnormal + .msupsub > .vlist-t > .vlist-r > .vlist > span[style*="margin-left:-"] {
  margin-left:0 !important;
}`;

// 官网的独立公式框会裁掉超出的部分，右上角的指数因此被切平一点。上下各放宽一些，再用负边距抵消，高度不变。
const room = `
[data-math-display="true"] .katex-display.katex-display${OUTSIDE_DOT} {
  padding-block:.25em; margin-block:-.25em;
}`;

export const handwrittenFormula = fonts + lines + spacing + room;
