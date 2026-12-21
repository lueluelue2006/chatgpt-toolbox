import { DOT_MESSAGE_SELECTOR } from './page.ts';

const OWN = DOT_MESSAGE_SELECTOR + '.self';
const DOT = DOT_MESSAGE_SELECTOR + '[data-dot-message]';
/** 读者自己也能给自己的消息点表情，那一种是按下状态。 */
const EMOJI = '.message-reaction[data-emoji]:not([aria-pressed="true"])';

/** Dot 在这条上点的表情，像 iMessage 那样。 */
export function dotEmojis(own: HTMLElement): string[] {
  return [...own.querySelectorAll<HTMLElement>(EMOJI)].map((button) => button.dataset.emoji!);
}

/** 从自己这条往后看，到自己的下一条为止。消息都是同一个列表里的兄弟元素，不用重新扫描整页。 */
export function dotRepliesTo(own: HTMLElement): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (
    let item = own.nextElementSibling;
    item && !item.matches(OWN);
    item = item.nextElementSibling
  )
    if (item.matches(DOT)) found.push(item as HTMLElement);
  return found;
}

/** 气泡本身，大小正好包住内容，伪元素可以挨着它定位。 */
export function dotBubble(message: HTMLElement): HTMLElement | null {
  return message.querySelector<HTMLElement>('.message-surface');
}
