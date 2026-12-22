import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { KEYBOARD_PATH } from '../../site/input/keymap.ts';
import { installComposition } from './composition.ts';
import { installCopyDraft } from './copy-draft.ts';
import { installKeyboard } from './keyboard.ts';
import { installKeyboardSettings } from './keyboard-settings.ts';
import { installLockedNewChat } from './locked-new-chat.ts';
import { inputFields } from './preferences.ts';

const input: Feature = {
  id: 'input',
  name: tr('输入、快捷键和 Prompt'),
  description: tr('发送和换行、自定义翻译、复制提示词开新对话。'),
  fields: inputFields,
  actions: [
    {
      id: 'native-keyboard',
      label: tr('快捷键设置…'),
      menu: true,
      run(ctx) {
        if (ctx.doc.location.pathname === KEYBOARD_PATH) {
          ctx.doc
            .querySelector('[data-toolbox-keyboard="inline"]')
            ?.scrollIntoView({ block: 'start' });
        } else {
          // 这个官方入口由站内导航切换到独立 Keyboard 页面，保留当前聊天历史。
          ctx.doc.location.hash = 'settings/Keyboard';
        }
      },
    },
  ],
  start(ctx) {
    installKeyboardSettings(ctx);
    installLockedNewChat(ctx);
    installKeyboard(ctx, installComposition(ctx));
    installCopyDraft(ctx);
  },
};
export default input;
