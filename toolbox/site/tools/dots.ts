import { activePage, isDots } from '../page.ts';

export const DOT_PROFILE = 'button[data-orbit-profile-trigger][aria-haspopup]';
const COMPOSER_BODY = '[data-composer-body]';
/** 官网头像连同名牌约 56px 宽，两侧再各留一点空隙。 */
const FULL_SIZE_GUTTER = 80;
const BUSY = /^(?:Thinking|Working|思考中|工作中|正在思考|正在工作)(?:\s*[.…]{1,3})?$/iu;

export type DotDock = 'gutter' | 'corner';

export function activeDotProfile(doc: Document): HTMLElement | null {
  if (!isDots(doc)) return null;
  return (
    [...activePage(doc).querySelectorAll<HTMLElement>(DOT_PROFILE)].find((button) =>
      button.checkVisibility(),
    ) ?? null
  );
}

/** 参与停靠判断的两块区域。窗口、侧栏或右侧面板改变宽度时，它们的尺寸会跟着变。 */
export function dotLayout(doc: Document, profile: HTMLElement): HTMLElement[] {
  return [
    profile.closest<HTMLElement>('main'),
    activePage(doc).querySelector<HTMLElement>(COMPOSER_BODY),
  ].filter((area) => area !== null);
}

/** 消息和输入框同宽居中。左侧空白放得下头像就停在那里，否则缩小放进标题栏左端。 */
export function dotDock(doc: Document, profile: HTMLElement): DotDock | null {
  const [main, composer] = dotLayout(doc, profile);
  if (!main || !composer) return null;
  const gutter = composer.getBoundingClientRect().left - main.getBoundingClientRect().left;
  return gutter >= FULL_SIZE_GUTTER ? 'gutter' : 'corner';
}

export function dotIsBusy(profile: HTMLElement): boolean {
  const explicit = profile.querySelector('[role="status"],[aria-live],[data-status]');
  if (explicit && BUSY.test(explicit.textContent?.trim() ?? '')) return true;
  if (profile.getAttribute('aria-busy') === 'true') return true;
  // 没有单独的状态属性时，按钮须同时显示名字和状态，避免把名叫 Working 的 Dot 误判为忙碌。
  const labels = [...profile.querySelectorAll('span')].filter(
    (el) => !el.childElementCount && el.textContent?.trim(),
  );
  return labels.length > 1 && labels.slice(1).some((el) => BUSY.test(el.textContent?.trim() ?? ''));
}
