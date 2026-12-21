import { activePage, composer } from '../page.ts';
import { committedProps } from '../react.ts';

export interface DraftAttachment {
  identity: string | File | Element;
  name?: string;
  /** 官网把长粘贴单独标成 isBigPaste，预览在上传结束前就会出现。 */
  pastedTextStatus?: string;
}
const visibleTray = '[data-composer-attachments][data-visible-attachments]';
const removeName = /^(?:remove\s+|移除\s*|删除\s*)(.+)$/iu;

/** 上传中官网已能显示可点击的 Send。预览里的进度控件消失，才可把图片连同提示词一起交给官网。 */
export function attachmentUploadInProgress(doc: Document): boolean {
  return !!composer(doc)
    ?.querySelector(visibleTray)
    ?.querySelector('[role="progressbar"],progress,[aria-busy="true"]');
}

/** 上传完成时，官网可能替换进度控件，也可能只启用原来的发送按钮。只在等待当前表单时观察。 */
export function observeAttachmentReadiness(form: HTMLFormElement, check: () => void) {
  const observer = new form.ownerDocument.defaultView!.MutationObserver(check);
  observer.observe(form, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'disabled',
      'aria-disabled',
      'aria-label',
      'aria-busy',
      'role',
      'data-visible-attachments',
    ],
  });
  return observer;
}

/** 文件选中后，官网会清空 file input，转而在附件栏显示每个文件的移除按钮。
 * 空附件栏也常驻。data-visible-attachments 出现后，才读取栏内的文件名。 */
function attachmentSources(doc: Document): (File | Element)[] {
  const surface = composer(doc) ?? activePage(doc).querySelector('[data-composer-body]');
  if (!surface) return [];
  const tray = surface.querySelector(visibleTray);
  if (tray) {
    const buttons = [...tray.querySelectorAll('button[aria-label]')].filter((button) =>
      removeName.test(button.getAttribute('aria-label') ?? ''),
    );
    if (buttons.length) return buttons;
  }
  const files = [...surface.querySelectorAll<HTMLInputElement>('input[type="file"]')].flatMap(
    (input) => Array.from(input.files ?? []),
  );
  if (files.length) return files;
  if (tray) return [tray];
  const chips = [
    ...surface.querySelectorAll(
      '[data-attachment-id],[data-composer-attachment-id],button[data-remove-attachment]',
    ),
  ];
  if (chips.length) return chips;
  return [...surface.querySelectorAll('button[aria-label]')].filter((button) =>
    /^(?:remove (?:file|attachment|image)|移除(?:文件|附件|图片))/i.test(
      button.getAttribute('aria-label') ?? '',
    ),
  );
}

export function hasAttachments(doc: Document): boolean {
  return attachmentSources(doc).length > 0;
}

/** 同名截图上传后官网会改名，也会重新挂载预览按钮。uploadId 在这两步前后保持一致。
 * 只有需要继续等待这批附件的发送操作才读取这个标识。 */
export function draftAttachments(doc: Document): DraftAttachment[] {
  return attachmentSources(doc).map((source) => {
    if (!('getAttribute' in source)) return { identity: source, name: source.name };
    const name = removeName.exec(source.getAttribute('aria-label') ?? '')?.[1];
    for (const props of committedProps(source)) {
      const attachment = props.attachment;
      if (
        attachment &&
        typeof attachment === 'object' &&
        'uploadId' in attachment &&
        typeof attachment.uploadId === 'string' &&
        attachment.uploadId
      ) {
        const file: DraftAttachment = { identity: attachment.uploadId, name };
        if ('isBigPaste' in attachment && attachment.isBigPaste === true) {
          file.pastedTextStatus =
            'status' in attachment && typeof attachment.status === 'string'
              ? attachment.status
              : 'unknown';
        }
        return file;
      }
    }
    return { identity: source, name };
  });
}

export function sameDraftAttachments(before: DraftAttachment[], after: DraftAttachment[]): boolean {
  return (
    before.length === after.length &&
    before.every((a, index) => {
      const b = after[index]!;
      if (a.identity === b.identity) return true;
      // 文件刚从系统选择器交给官网时可能还没有上传标识。两边已有标识时，即使重名也必须精确匹配。
      if (typeof a.identity === 'string' && typeof b.identity === 'string') return false;
      return !!a.name && a.name === b.name;
    })
  );
}
