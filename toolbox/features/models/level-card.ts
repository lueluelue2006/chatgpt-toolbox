import type { FeatureContext } from '../../core/feature.ts';
import { levelRank, type ModelLevel } from '../../site/models/levels.ts';
import { composer } from '../../site/page.ts';
import css from './level-card.css';

/** 卡片连同间距大约的高度。 */
const ROOM = 130;
const GAP = 16;

/**
 * 换档后的提示。挨着输入框，因为按快捷键时视线在那里。
 * 对话页的输入框贴着窗口底边，卡片放上方。新对话首页的输入框在中间，上方是标题，放下方才不会盖住它。
 * 带说明文字时停留久一点，单纯报档位的很快消失，不挡正文。
 */
export function makeLevelCard(ctx: FeatureContext) {
  const { doc, win, signal } = ctx;
  const host = doc.createElement('div');
  host.dataset.toolboxUi = 'level';
  const style = doc.createElement('style');
  style.textContent = css;
  const card = doc.createElement('div');
  card.setAttribute('role', 'status');
  const family = doc.createElement('small');
  const title = doc.createElement('strong');
  const note = doc.createElement('span');
  card.append(family, title, note);
  host.attachShadow({ mode: 'open' }).append(style, card);
  let timeout = 0;
  ctx.onCleanup(() => {
    win.clearTimeout(timeout);
    host.remove();
  });

  return (level: ModelLevel, message = ''): void => {
    const box = composer(doc)?.getBoundingClientRect();
    if (signal.aborted || !box) return;
    if (!host.isConnected) doc.body.append(host);
    family.textContent = level.title ? level.family : '';
    title.textContent = level.title ?? level.family;
    note.textContent = message;
    card.style.setProperty('--rank', `var(--cgt-rank-${levelRank(level)})`);
    const above = win.innerHeight - box.bottom < ROOM;
    card.style.left = box.left + box.width / 2 + 'px';
    card.style.bottom = above ? win.innerHeight - box.top + GAP + 'px' : 'auto';
    card.style.top = above ? 'auto' : box.bottom + GAP + 'px';
    card.classList.add('on');
    win.clearTimeout(timeout);
    timeout = win.setTimeout(() => card.classList.remove('on'), message ? 2800 : 1500);
  };
}
