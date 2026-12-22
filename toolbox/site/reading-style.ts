import { luminance, PALETTE } from '../core/theme.ts';
import {
  ASSISTANT_BODY_SELECTOR,
  COMPOSER_SELECTOR,
  EDITOR_SELECTOR,
  USER_BUBBLE_SELECTOR,
  DOT_BODY_SELECTOR,
  DOT_MESSAGE_SELECTOR,
} from './page.ts';

// 两套渲染的加粗最终都是 <strong>。样式投到正文容器，流式节点换成最终段落时仍然有效。
export const assistantEmphasis = `
@media (forced-colors:none) {
  ${ASSISTANT_BODY_SELECTOR} strong { color:var(--cgt-key); }
}`;

/**
 * 官网的选区是半透明浅蓝，还把字改成黑色。普通对话的气泡是浅色时还看得见，
 * Dot 的气泡是白字配用户自选的强调色（例如灰蓝），选中后字变黑、底色几乎不变。
 * 两边都换成不透明的浅蓝配黑字：和官网在浅灰底上的选区看起来一样，换到任何气泡上都清楚。
 */
export const userSelection = `
@media (forced-colors:none) {
  :is(${USER_BUBBLE_SELECTOR}, ${USER_BUBBLE_SELECTOR} *, ${DOT_MESSAGE_SELECTOR}.self, ${DOT_MESSAGE_SELECTOR}.self *)::selection {
    background:var(--cgt-select); color:var(--cgt-on-select); text-shadow:none;
  }
}`;

const [LIGHT_BUBBLE] = PALETTE.tint;

/**
 * 浅色主题里自己的消息用淡粉底；深色主题保持官网的灰色气泡。
 * 输入框右端的语音、发送、停止按钮两种主题都上色：浅色紫，深色绿。
 * 官网用变量给它们上色，所以只在气泡和输入框里改变量，悬停和禁用状态仍由官网处理。
 * 气泡另有一个亮度变量，官网靠它调整里面链接和文件名的深浅，换底色要一起换。
 * Dot 的气泡和发送键是 Dot 自己的强调色，两者一致，用户在 Dot 里自己选，不改；
 * Dot 的输入框没有 form，按 COMPOSER_SELECTOR 选不到它。打印时保留官网的黑白样式。
 */
export const sentColor = `
@media screen and (forced-colors:none) {
  :root:not([data-theme="dark"]) ${USER_BUBBLE_SELECTOR} {
    --color-background-user-message:var(--cgt-tint);
    --color-text-user-message:var(--cgt-on-tint);
    --color-text:var(--cgt-on-tint);
    --user-message-background-luminance:${luminance(LIGHT_BUBBLE).toFixed(4)};
    background-color:var(--cgt-tint);
    color:var(--cgt-on-tint);
  }
  :is(${COMPOSER_SELECTOR}, ${COMPOSER_SELECTOR} [data-composer-body]) {
    --color-background-composer-primary:var(--cgt-action);
    --color-text-composer-primary:var(--cgt-on-action);
  }
}`;

/** 官网按自己的开关把提示放在两处之一，识别都与语言无关：
 * 输入框下方是单独的占位行，最小高度为 24px，只隐藏消费提示可见性变量的免复制行，保留同一页脚里的输入框和滚动按钮；
 * 回复的操作栏旁边是一小段免复制说明，每隔几小时在刚发出的那轮出现一次，官网只在这里同时用到这三个类。 */
export const hideDisclaimer = `
:is([class*="--thread-composer-disclaimer-visibility"], .w-fit.text-pretty.text-codex-description)[data-markdown-copy="exclude"] {
  display:none !important;
}`;

/** 输入框到窗口底边的留白，官网默认 24px。计时和队列贴紧输入框后用不了这么多，收到正好一行。
 * 官网的滚动区、页脚和浮层都从这个变量取值，窗口很矮时官网自己也会调小它。 */
export const compactComposerInset = `:root{--thread-composer-bottom-inset:16px}`;

const PROSE = '"OpenAI Sans",var(--font-sans,system-ui),sans-serif';

/** 只给正文根和编辑器设继承字体。代码、数学排版及编辑器内显式指定的字体继续生效。
 * 回复里的段落、列表和表格由官网的类直接指定 var(--font-content)，不继承外层，所以这个变量也要改。
 * Dot 的消息气泡用 message-text。这些选择器只存在于对话里，因此不需要观察页面切换，也不影响网站其他界面。 */
export const chatFont = `
:is(${ASSISTANT_BODY_SELECTOR},${USER_BUBBLE_SELECTOR},${DOT_BODY_SELECTOR},${EDITOR_SELECTOR}) {
  --font-content:${PROSE};
  font-family:${PROSE};
}`;
