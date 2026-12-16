import { activePage, TURN_SELECTOR, USER_BUBBLE_SELECTOR, USER_UNIT_SELECTOR } from '../page.ts';

const INTERACTIVE = 'a[href],button,[role="button"],[role="link"],[aria-haspopup="dialog"]';
const NON_CONTENT = 'nav,[role="menu"],[role="toolbar"],[aria-hidden="true"],[hidden]';
const USER_CONTENT = `${USER_UNIT_SELECTOR},${USER_BUBBLE_SELECTOR}`;
const GENERATED =
  /generated image|image generated|image (?:was )?created|已生成(?:的)?(?:图像|图片)|生成的(?:图像|图片)/iu;

export interface Photo {
  readonly element: HTMLImageElement;
  readonly src: string;
  readonly srcset: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

function contentPhoto(img: HTMLImageElement): boolean {
  if (!(img.currentSrc || img.getAttribute('src')) || img.closest(NON_CONTENT)) return false;
  // 正文经常夹有头像、emoji、工具图标。缩略预览的原图像素可能很大，以屏幕可见尺寸优先过滤。
  const rect = img.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) return Math.max(rect.width, rect.height) >= 48;
  return img.getClientRects().length > 0 && Math.max(img.naturalWidth, img.naturalHeight) >= 48;
}

export function describePhoto(img: HTMLImageElement): Photo {
  return {
    element: img,
    src: img.currentSrc || img.src,
    srcset: img.srcset,
    alt: img.alt,
    width: img.naturalWidth,
    height: img.naturalHeight,
  };
}

/** 顺序跟随当前页面的原生轮次和图像，隐藏的首页与非正文控件不进入前后翻页。 */
export function conversationPhotos(doc: Document): Photo[] {
  return Array.from(activePage(doc).querySelectorAll<HTMLImageElement>(`${TURN_SELECTOR} img`))
    .filter(contentPhoto)
    .map(describePhoto);
}

export function imageAtTarget(doc: Document, target: Element): HTMLImageElement | null {
  let img = target.closest<HTMLImageElement>('img');
  if (!img && target.matches(INTERACTIVE)) {
    const children = target.querySelectorAll<HTMLImageElement>('img');
    if (children.length === 1) img = children[0] ?? null;
  }
  if (!img || !activePage(doc).contains(img) || !img.closest(TURN_SELECTOR)) return null;
  return contentPhoto(img) ? img : null;
}

export function nativeImageAction(img: HTMLImageElement): HTMLElement | null {
  const action = img.closest<HTMLElement>(INTERACTIVE);
  if (action) return action;
  // 少数原生图片入口只通过鼠标形状标出可点击，点击时仍交给网站进行编辑或打开其查看器。
  const cursor = img.ownerDocument.defaultView?.getComputedStyle(img).cursor;
  return cursor === 'pointer' || cursor === 'zoom-in' ? img : null;
}

export function imageFromUser(img: HTMLImageElement): boolean {
  return img.closest(USER_CONTENT) !== null;
}

function isGeneratedPhoto(img: HTMLImageElement): boolean {
  const action = img.closest(INTERACTIVE);
  return (
    action?.getAttribute('data-testid') === 'generated-image-preview' ||
    [img.alt, action?.getAttribute('aria-label')].some((text) => !!text && GENERATED.test(text))
  );
}

/** 输入侧附件和还在下载的占位图片都不构成输出证据；整轮完成由发送适配层结合原生状态确认。 */
export function loadedGeneratedImage(turn: Element): HTMLImageElement | null {
  for (const img of turn.querySelectorAll<HTMLImageElement>('img')) {
    if (
      !imageFromUser(img) &&
      !img.closest(NON_CONTENT) &&
      img.complete &&
      img.naturalWidth > 0 &&
      img.naturalHeight > 0 &&
      isGeneratedPhoto(img)
    )
      return img;
  }
  return null;
}
