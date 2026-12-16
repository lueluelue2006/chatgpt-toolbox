import {
  activeConversation,
  activePage,
  composer,
  USER_UNIT_SELECTOR,
  userMessageEditForm,
} from '../page.ts';
import type { TurnObservation } from '../turn-metadata.ts';

/** 修改历史消息和从页底发送都会产生 action=next。官网可以在输入时预取，也可能在发请求前卸载编辑框。
 * 因此在行内表单提交时记下当前会话，用这次手势识别随后的发送，让页底队列和模型核验能跳过历史编辑。 */
export function observeInlineEdit(doc: Document) {
  const scope = new doc.defaultView!.AbortController();
  const options = { capture: true, passive: true, signal: scope.signal };
  let pending: { conversation: string; at: number } | null = null;
  function cancel() {
    pending = null;
  }
  doc.defaultView!.addEventListener('pagehide', cancel, options);
  for (const name of ['pointerdown', 'focusin', 'beforeinput'])
    doc.addEventListener(
      name,
      (e) => {
        if (
          pending &&
          e.target instanceof doc.defaultView!.Node &&
          composer(doc)?.contains(e.target)
        )
          cancel();
      },
      options,
    );
  doc.addEventListener(
    'submit',
    (event) => {
      const form = userMessageEditForm(doc, event.target);
      const conversation = form && activeConversation(doc);
      pending = conversation ? { conversation, at: Date.now() } : null;
    },
    options,
  );
  function identify(event: TurnObservation): void {
    if (
      (event.kind !== 'prepare' && event.kind !== 'send') ||
      event.origin ||
      event.internalContinuation
    )
      return;
    const chat = activeConversation(doc);
    if (!chat || (event.conversationId && event.conversationId !== chat)) return;
    if (pending && (event.at - pending.at > 15_000 || chat !== pending.conversation)) cancel();
    if (event.kind === 'prepare') {
      if (pending || activePage(doc).querySelector(USER_UNIT_SELECTOR + ' form'))
        event.origin = 'message-edit';
      return;
    }
    if (
      !pending ||
      event.operation !== 'next' ||
      event.conversationId !== pending.conversation ||
      !event.messageId
    )
      return;
    event.origin = 'message-edit';
    cancel();
  }
  return { identify, stop: () => scope.abort() };
}
