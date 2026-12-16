import { X_IMAGE_TYPE, xMediaUrl } from '../../site/x-images.ts';
import { directImageUrl, publicMediaUrl } from './public-image.ts';

export { X_IMAGE_TYPE };

export function hasWebDrag(
  types: readonly string[],
  nativeFiles = types.includes('Files'),
): boolean {
  return (
    !nativeFiles &&
    types.some(
      (type) =>
        type === X_IMAGE_TYPE ||
        type === 'text/html' ||
        type === 'text/uri-list' ||
        type === 'text/plain',
    )
  );
}

/** 同一张图可能重复出现在拖放数据中。多张不同图片或无法确定来源时，保留网页自己的处理。 */
function onlyImage(values: readonly string[], parse: (raw: string) => URL | null): URL | null {
  let result: URL | null = null;
  for (const value of values) {
    const url = parse(value);
    if (!url || (result && result.href !== url.href)) return null;
    result = url;
  }
  return result;
}

/** 在 drop 事件同步读取，浏览器会在事件结束后收回拖放数据的读取权限。 */
export function imageFromTransfer(transfer: DataTransfer, doc: Document): URL | null {
  // dragover 的受保护数据区只能看类型。到了 drop 才能核对文件数：
  // Chrome 有时声明 Files 却没附文件，此时仍可使用用户具体拖动的图片地址。
  if (!hasWebDrag(transfer.types, transfer.files.length > 0)) return null;
  const marked = transfer.getData(X_IMAGE_TYPE);
  if (marked) {
    const publicUrl = publicMediaUrl(marked);
    return publicUrl ? xMediaUrl(publicUrl.href) : null;
  }

  const uriList = transfer.getData('text/uri-list');
  const entries = uriList
    .split(/\r?\n/u)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('#'));
  const direct = entries.length
    ? onlyImage(entries, directImageUrl)
    : directImageUrl(transfer.getData('text/plain'));
  const html = transfer.getData('text/html');
  if (html) {
    // template 的内容不会挂进页面或加载 img/iframe 等外部资源。只取 img 本身的 src，
    // 它外层的 a.href 往往指向整条帖子，无法区分用户拖的是帖中的哪一张图。
    const sources = imageSources(html, doc);
    if (sources.length) {
      return onlyImage(sources, (source) => {
        const absolute = publicMediaUrl(source);
        if (absolute || !source || !direct || /[:\\]/.test(source)) return absolute;
        // 相对 src 的出处是原标签页。只有 URI 数据能独立确认是同一张图时才采用。
        return URL.parse(source, direct.href)?.href === direct.href ? direct : null;
      });
    }
  }
  return direct;
}

function imageSources(html: string, doc: Document): string[] {
  const template = doc.createElement('template');
  try {
    template.innerHTML = html;
  } catch {
    // Trusted Types 策略可能拒绝解析外部 HTML，这时只使用浏览器提供的图片直链。
    return [];
  }
  return [...template.content.querySelectorAll('img')].map((img) => img.getAttribute('src') ?? '');
}
