import type { FeatureContext } from '../../core/feature.ts';
import { matchesShortcut } from '../../core/shortcuts.ts';
import { availableComposerSubmission, readSendState } from '../../site/sending.ts';
import {
  backgroundButton,
  draftField,
  isDots,
  nativeSendButton,
} from '../../site/input/controls.ts';
import { composerKeyAction, plainEnter } from '../../site/input/keymap.ts';
import { onComposerKey } from '../../site/input/composer-keys.ts';
import { submitComposerKey } from '../../site/input/native-composer.ts';
import { inTextChat } from '../../site/models.ts';
import { insertText } from '../../site/input/text.ts';
import { dotsDefault, dotsKey } from './preferences.ts';
import { promptShortcuts } from './prompts.ts';

function claim(event: KeyboardEvent): void {
  event.preventDefault();
  event.stopImmediatePropagation();
}

export function installKeyboard(
  ctx: FeatureContext,
  composing: (event: KeyboardEvent) => boolean,
): void {
  const { doc } = ctx;
  const runPrompt = promptShortcuts(ctx);
  onComposerKey(doc, 'input', ctx.signal, (event) => {
    if (event.defaultPrevented || composing(event)) return;
    const field = draftField(doc);
    if (!field || !(event.target instanceof ctx.win.Node) || !field.contains(event.target)) return;
    if (plainEnter(event)) {
      claim(event);
      insertText(field, '\n');
      return;
    }
    if (runPrompt(event)) return;
    const enter = event.key === 'Enter';
    if (isDots(doc)) {
      if (matchesShortcut(event, ctx.settings.get(dotsKey, dotsDefault))) {
        claim(event);
        if (!event.repeat) nativeSendButton(doc)?.click();
      } else if (enter && !event.ctrlKey && !event.altKey && !event.metaKey) {
        claim(event);
        insertText(field, '\n');
      }
      return;
    }
    if (!enter) return;
    const action = composerKeyAction(doc, event);
    if (action !== 'send' && action !== 'background') return;
    // 本轮生图完成时，旧的图片节点会继续留在页面。只采信此刻的原生状态，让空闲的 ⌘Enter 正常发送。
    claim(event);
    if (event.repeat) return;
    if (readSendState(doc).busy) {
      // 用户关闭排队后，普通发送键仍跟随官网在工具调用间隙开放的蓝箭头。
      if (action === 'send') availableComposerSubmission(doc)?.click();
      return;
    }
    const button = action === 'background' ? backgroundButton(doc) : nativeSendButton(doc);
    if (!button) return;
    // 优先走官网自己的键盘提交，它会立即清空输入框。
    if (action === 'send' && inTextChat(doc) && submitComposerKey(doc, event)) return;
    button.click();
  });
}
