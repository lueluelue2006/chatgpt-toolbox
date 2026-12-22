import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { icon } from '../../core/icon.ts';
import { keepInConversationHeader } from '../../site/header.ts';
import css from './lock-button.css';

const BODY =
  ' M12 14.25v2.5 M7.5 10h9a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5v-5A2.5 2.5 0 0 1 7.5 10Z';
const SHACKLES = [
  ['unlocked', 'M7 10V7.6a5 5 0 0 1 9.4-2.35'],
  ['locked', 'M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10'],
] as const;

/** 对话标题右侧的锁。aria-pressed 同时决定图标和读屏状态。 */
export function mountLockButton(ctx: FeatureContext, toggle: () => void) {
  const { doc } = ctx;
  const host = doc.createElement('div');
  host.dataset.toolboxUi = 'reading-lock';
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = css;
  const button = doc.createElement('button');
  button.type = 'button';
  for (const [name, shackle] of SHACKLES) {
    const svg = icon(doc, shackle + BODY);
    svg.setAttribute('class', name);
    button.append(svg);
  }
  button.addEventListener('click', toggle, { signal: ctx.signal });
  root.append(style, button);
  keepInConversationHeader(doc, host, ctx.signal);
  return (locked: boolean) => {
    button.setAttribute('aria-pressed', String(locked));
    button.title = locked
      ? tr('阅读锁已开启：回复生成时停在你正在读的位置')
      : tr('阅读锁已关闭：点击后停在当前位置');
    button.setAttribute('aria-label', button.title);
  };
}
