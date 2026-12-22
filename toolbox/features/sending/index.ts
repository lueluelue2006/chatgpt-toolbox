import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { watchKeyboardAccount } from '../../site/input/keyboard-scope.ts';
import { captureActiveIdentity, readActiveScope, watchActiveScope } from '../../storage/account.ts';
import { SendingController } from './controller.ts';
import { ADD, IMMEDIATE } from './keys.ts';

const sending: Feature = {
  id: 'sending',
  name: tr('消息队列与 Pro 确认'),
  description: tr(
    '回复时按 ⌘Enter 排队，回复完成后依次发送。高档位发送、停止前核对，取消时保留草稿。',
  ),
  fields: [
    { kind: 'boolean', key: 'sending.confirmPro', label: tr('Pro 操作确认'), defaultValue: true },
    { kind: 'boolean', key: 'sending.queueEnabled', label: tr('启用消息队列'), defaultValue: true },
    { kind: 'shortcut', key: ADD, label: tr('发送或忙时排队'), defaultValue: 'Meta+Enter' },
    { kind: 'shortcut', key: IMMEDIATE, label: tr('立即插话'), defaultValue: 'Shift+Meta+Enter' },
  ],
  start(ctx) {
    ctx.onCleanup(
      watchKeyboardAccount(
        ctx.doc,
        {
          capture: captureActiveIdentity,
          read: readActiveScope,
          watch: watchActiveScope,
        },
        {
          changed() {
            /* 按键发生时同步读取当前账户的绑定。 */
          },
          error: (error) => ctx.report(tr('快捷键账户'), String(error)),
        },
      ),
    );
    new SendingController(ctx);
  },
};
export default sending;
