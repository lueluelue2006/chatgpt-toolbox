/** 在真实网页图片、链接文字和多图帖之间标明用户实际拖起的那一张。 */
export const X_IMAGE_TYPE = 'text/x-chatgpt-toolbox-x-image';

export function xMediaUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'pbs.twimg.com' ||
    url.username ||
    url.password ||
    url.port ||
    !/^\/media\/[\w-]+(?:\.[\w-]+)?$/.test(url.pathname)
  ) {
    return null;
  }
  return url;
}

function mediaForImage(element: Element | null): URL | null {
  if (element?.localName !== 'img') return null;
  const image = element as HTMLImageElement;
  return xMediaUrl(image.currentSrc || image.src);
}

/** X 可以把拖动交给包住图片的帖子链接。只在明确的照片链接内寻找唯一媒体。 */
function photoLink(element: Element): HTMLAnchorElement | null {
  const link = element.closest<HTMLAnchorElement>('a[href]');
  if (!link || !/^\/(?:[^/]+\/status|i\/web\/status)\/\d+\/photo\/\d+\/?$/.test(link.pathname)) {
    return null;
  }
  return link.origin === element.ownerDocument.location?.origin ? link : null;
}

export function xImageAt(target: Element): URL | null {
  const direct = mediaForImage(target);
  if (direct) return direct;
  const link = photoLink(target);
  if (!link) return null;
  let result: URL | null = null;
  for (const image of link.querySelectorAll('img')) {
    const url = mediaForImage(image);
    if (!url) continue;
    if (result && result.href !== url.href) return null;
    result = url;
  }
  return result;
}

/** 给 X 标签页原本的拖动补一个媒体地址，其余浏览器格式与默认操作照常。 */
export function startImageSource(win: Window): () => void {
  const doc = win.document;
  if (doc.location.origin !== 'https://x.com') return () => undefined;
  let press: { element: Element; url: URL } | null = null;
  const remember = (event: PointerEvent) => {
    press = null;
    if (!event.isTrusted || event.button !== 0) return;
    const element = event.composedPath().find(isElement);
    if (!element) return;
    const url = xImageAt(element);
    if (url) press = { element, url };
  };
  const forget = () => {
    press = null;
  };
  const mark = (event: DragEvent) => {
    const from = press;
    forget();
    if (!event.isTrusted || !event.dataTransfer) return;
    const element = event.composedPath().find(isElement);
    if (!element) return;
    // 鼠标按住图片但拖起的是其父链接时，鼠标命中的图片最精确。
    const url = from && element.contains(from.element) ? from.url : xImageAt(element);
    if (url) event.dataTransfer.setData(X_IMAGE_TYPE, url.href);
  };
  doc.addEventListener('pointerdown', remember, true);
  doc.addEventListener('pointerup', forget, true);
  doc.addEventListener('dragstart', mark, true);
  return () => {
    forget();
    doc.removeEventListener('pointerdown', remember, true);
    doc.removeEventListener('pointerup', forget, true);
    doc.removeEventListener('dragstart', mark, true);
  };
}

function isElement(target: EventTarget): target is Element {
  return (target as Node).nodeType === 1;
}
