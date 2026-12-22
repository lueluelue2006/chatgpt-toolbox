import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { captureActiveIdentity } from '../../storage/account.ts';
import {
  attachmentUploadInProgress,
  draftAttachments,
  observeAttachmentReadiness,
  sameDraftAttachments,
  type DraftAttachment,
} from '../../site/input/attachment-state.ts';
import { draftField, nativeSendButton, type DraftField } from '../../site/input/controls.ts';
import { readDraft } from '../../site/input/text.ts';
import { readSendState } from '../../site/sending.ts';

function cancelOnInteraction(form: HTMLFormElement, signal: AbortSignal, cancel: () => void) {
  const doc = form.ownerDocument;
  const options = { capture: true, signal };
  for (const name of [
    'beforeinput',
    'paste',
    'drop',
    'change',
    'compositionstart',
    'click',
    'submit',
  ])
    form.addEventListener(name, cancel, options);
  doc.addEventListener('pointerdown', cancel, options);
  doc.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') cancel();
    },
    options,
  );
  doc.addEventListener(
    'visibilitychange',
    () => {
      if (doc.hidden) cancel();
    },
    options,
  );
  doc.defaultView!.addEventListener('pagehide', cancel, options);
}

/** 图片预览可以先于上传完成出现。一次快捷键只提交当时那份草稿和附件，
 * 即使官网后来启用了按钮，用户已改字、换图或手动发送也要撤销这次等待。 */
export function promptSender(ctx: FeatureContext) {
  const { win, doc } = ctx;
  let pending: AbortController | null = null;
  function cancel() {
    pending?.abort();
    pending = null;
  }
  ctx.onCleanup(cancel);
  function submit(field: DraftField, expected: readonly string[], files: DraftAttachment[]) {
    const form = field.closest('form');
    if (!form) return;
    const path = win.location.pathname;
    const account = captureActiveIdentity(doc);
    const task = new win.AbortController();
    pending = task;
    cancelOnInteraction(form, task.signal, cancel);
    let observer: MutationObserver | undefined;
    let timer = 0;
    const check = () => {
      if (task.signal.aborted) return;
      if (
        ctx.signal.aborted ||
        path !== win.location.pathname ||
        draftField(doc) !== field ||
        (account && !account())
      )
        return cancel();
      const now = draftAttachments(doc);
      if (!sameDraftAttachments(files, now) || !expected.includes(readDraft(field).trimEnd())) {
        cancel();
        ctx.notify(tr('草稿或附件有变化，请检查后手动发送'));
        return;
      }
      const button = (!files.length || !attachmentUploadInProgress(doc)) && nativeSendButton(doc);
      if (button) {
        cancel();
        button.click();
        return;
      }
      if (!files.length || readSendState(doc).busy) {
        cancel();
        ctx.notify(tr('请检查带有 Prompt 的草稿后手动发送'));
        return;
      }
      if (observer) return;
      observer = observeAttachmentReadiness(form, check);
      timer = win.setTimeout(() => {
        cancel();
        ctx.notify(tr('附件还未就绪，翻译提示词和草稿已保留，请手动发送'));
      }, 60_000);
    };
    // 原生编辑事务结束后再读按钮，模型确认、排队和发送仍走同一个官网点击入口。
    const frame = win.requestAnimationFrame(check);
    task.signal.addEventListener(
      'abort',
      () => {
        win.cancelAnimationFrame(frame);
        win.clearTimeout(timer);
        observer?.disconnect();
      },
      { once: true },
    );
  }
  return { submit, waiting: () => pending !== null };
}
