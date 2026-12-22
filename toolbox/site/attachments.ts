import { tr } from '../core/i18n.ts';
import { composer } from './page.ts';

/** 官网可能在拖动时用一层遮罩覆盖输入框，松手点仍需位于当前输入框区域内。 */
export function droppedOnComposer(doc: Document, event: DragEvent): HTMLFormElement | null {
  const form = composer(doc);
  if (!form || event.composedPath().includes(form)) return form;
  const rect = form.getBoundingClientRect();
  const inside =
    rect.width > 0 &&
    rect.height > 0 &&
    event.clientX >= rect.left &&
    event.clientX < rect.right &&
    event.clientY >= rect.top &&
    event.clientY < rect.bottom;
  return inside ? form : null;
}

function accepts(input: HTMLInputElement, file: File): boolean {
  if (!input.accept) return true;
  return input.accept
    .toLowerCase()
    .split(',')
    .some((token) => {
      const kind = token.trim();
      return (
        kind === file.type ||
        kind === 'image/*' ||
        (kind.startsWith('.') && file.name.toLowerCase().endsWith(kind))
      );
    });
}

/** Chat 的当前输入框分别给照片、照片或视频、一般文件提供原生多选框。相机输入只负责拍摄。 */
function imageInput(form: HTMLFormElement, file: File): HTMLInputElement | null {
  const inputs = [
    ...form.querySelectorAll<HTMLInputElement>('input[type="file"][multiple]'),
  ].filter(
    (input) =>
      !input.matches(':disabled') &&
      !input.hasAttribute('capture') &&
      !input.hasAttribute('webkitdirectory') &&
      accepts(input, file),
  );
  for (const name of ['Attach photos', 'Attach photos or videos', 'Attach files']) {
    const input = inputs.find((item) => item.getAttribute('aria-label') === name);
    if (input) return input;
  }
  // 名称会本地化。只有一个明确的图片专用入口时，仍可用它提交同一份文件。
  const photos = inputs.filter((item) => item.accept.trim().toLowerCase() === 'image/*');
  if (photos.length === 1) return photos[0] ?? null;
  return inputs.length === 1 ? (inputs[0] ?? null) : null;
}

/** 和从文件选择器选中一张照片走同一个 change 入口，已有附件与草稿交给官网管理。 */
export function attachImage(form: HTMLFormElement, file: File): void {
  const view = form.ownerDocument.defaultView;
  const input = imageInput(form, file);
  if (!view || !input) throw new Error(tr('当前输入框没有可用的照片附件入口'));
  const transfer = new view.DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new view.Event('change', { bubbles: true }));
}
