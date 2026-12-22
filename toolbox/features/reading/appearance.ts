import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import {
  assistantEmphasis,
  chatFont,
  hideComposerDisclaimer,
  sentColor,
  userSelection,
} from '../../site/reading-style.ts';

export function addStyle(ctx: FeatureContext, css: string): void {
  const style = ctx.doc.createElement('style');
  style.textContent = css;
  (ctx.doc.head ?? ctx.doc.documentElement).append(style);
  ctx.onCleanup(() => style.remove());
}

export const boldColors: Feature = {
  id: 'assistant-bold-colors',
  name: tr('回复加粗上色'),
  description: tr('浅色主题使用紫色，深色主题使用绿色。'),
  start(ctx) {
    addStyle(ctx, assistantEmphasis);
  },
};

export const sentMessageColor: Feature = {
  id: 'sent-message-color',
  name: tr('我的消息和发送键上色'),
  description: tr(
    '浅色主题里自己的消息用淡粉色。输入框的语音、发送和停止按钮浅色用紫色，深色用绿色。Dot 保留它自己的颜色。',
  ),
  start(ctx) {
    addStyle(ctx, sentColor);
  },
};

export const selectionContrast: Feature = {
  id: 'user-selection-contrast',
  name: tr('自己消息的选区换色'),
  description: tr('在自己发送的内容中选中文字时用不透明的浅蓝底，Dot 里也一样。'),
  start(ctx) {
    addStyle(ctx, userSelection);
  },
};

export const composerDisclaimer: Feature = {
  id: 'hide-composer-disclaimer',
  name: tr('隐藏输入框底部提示'),
  description: tr('收起“ChatGPT can make mistakes”整行及其占用的高度。'),
  start(ctx) {
    addStyle(ctx, hideComposerDisclaimer);
  },
};

export const proseFont: Feature = {
  id: 'chat-prose-font',
  name: tr('对话正文字体'),
  description: tr(
    '和 ChatGPT 对话的消息正文、输入框使用 OpenAI Sans，网站其余界面不变。公式另有开关。',
  ),
  start(ctx) {
    addStyle(ctx, chatFont);
  },
};
