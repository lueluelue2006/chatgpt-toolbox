import { TURN_SELECTOR } from '../page.ts';

export const EMBED = 'iframe[sandbox]';

export function toolCardBox(frame: Element): HTMLElement | null {
  return frame.localName === 'iframe' && frame.closest(TURN_SELECTOR) ? frame.parentElement : null;
}

/** 只优化原生已经固定尺寸的工具卡。等高占位可让阅读锁和图钉的坐标保持稳定。 */
export function sizedToolCard(frame: Element): { box: HTMLElement; height: number } | null {
  const box = toolCardBox(frame);
  if (!box || box.children.length !== 1 || box.isContentEditable) return null;
  const explicit = box.style.height || (frame as HTMLElement).style.height;
  const px = /^(\d+(?:\.\d+)?)px$/u.exec(explicit)?.[1];
  if (!px) return null;
  const height = Number(px);
  if (height <= 0 || height > 32768) return null;
  return { box, height };
}
