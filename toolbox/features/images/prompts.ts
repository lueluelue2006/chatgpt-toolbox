import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { TURN_SELECTOR, turns } from '../../site/page.ts';
import { cachedPrompts, photoFile } from '../../site/images/prompt-source.ts';
import { observeTurnRequests } from '../../site/turn-requests.ts';
import css from './prompts.css';

const NOTE = 'data-cgt-image-prompts';

function promptNote(ctx: FeatureContext, prompts: readonly string[]): HTMLDetailsElement {
  const { doc } = ctx;
  const note = doc.createElement('details');
  note.setAttribute(NOTE, '');
  note.setAttribute('data-toolbox-ui', '');
  // 官网复制整条回复时会跳过带这个标记的内容。
  note.setAttribute('data-markdown-copy', 'exclude');
  const summary = doc.createElement('summary');
  summary.textContent = tr('生图提示词');
  note.append(summary);
  for (const prompt of prompts) {
    const section = doc.createElement('section');
    const text = doc.createElement('p');
    text.textContent = prompt;
    const copy = doc.createElement('button');
    copy.type = 'button';
    copy.textContent = tr('复制');
    copy.onclick = async () => {
      try {
        await ctx.win.navigator.clipboard.writeText(prompt);
        copy.textContent = tr('已复制');
      } catch {
        copy.textContent = tr('复制失败');
      }
      ctx.win.setTimeout(() => (copy.textContent = tr('复制')), 1500);
    };
    section.append(text, copy);
    note.append(section);
  }
  return note;
}

/** 图片载入时才查一次，流式文字不触发任何检查。提示词只留在本页内存里。 */
export const promptFeature: Feature = {
  id: 'image-prompt',
  name: tr('生图提示词'),
  description: tr('生成的图片下面可以展开官网实际使用的提示词，并能复制。'),
  start(ctx) {
    const { doc } = ctx;
    const known = new Map<string, string>();
    const shown = new WeakMap<Element, string>();
    const style = doc.createElement('style');
    style.textContent = css;

    function update(turn: Element): void {
      const files = new Set(
        Array.from(turn.querySelectorAll('img'), photoFile).filter((file) => file !== null),
      );
      if (!files.size) return;
      if ([...files].some((file) => !known.has(file)))
        for (const [file, prompt] of cachedPrompts(doc)) known.set(file, prompt);
      // 一次生成几张图时，提示词常常完全相同，只列一遍。
      const prompts = [...new Set([...files].flatMap((file) => known.get(file) ?? []))];
      const key = prompts.join('\n\n');
      const old = turn.querySelector(`:scope > [${NOTE}]`);
      if (!prompts.length || (old && shown.get(turn) === key)) return;
      if (!style.isConnected) (doc.head ?? doc.documentElement).append(style);
      const note = promptNote(ctx, prompts);
      shown.set(turn, key);
      if (old) old.replaceWith(note);
      else turn.append(note);
      ctx.diagnose('images.prompt', true, tr('已从官网的对话数据里取到提示词。'));
    }

    ctx.diagnose('images.prompt', null, tr('打开含有生成图片的对话后可检验。'));
    doc.addEventListener(
      'load',
      (event) => {
        const target = event.target;
        const turn = target instanceof ctx.win.HTMLImageElement && target.closest(TURN_SELECTOR);
        if (turn) update(turn);
      },
      { capture: true, signal: ctx.signal },
    );
    // 刚生成的图还不在官网的历史缓存里，提示词在它的回复流中，可能比图片晚到。
    ctx.onCleanup(
      observeTurnRequests(ctx.win, ctx.signal, ({ imagePrompts }) => {
        if (!imagePrompts?.length) return;
        for (const [file, prompt] of imagePrompts) known.set(file, prompt);
        turns(doc).slice(-2).forEach(update);
      }),
    );
    turns(doc).forEach(update);
    return () => {
      style.remove();
      for (const note of doc.querySelectorAll(`[${NOTE}]`)) note.remove();
    };
  },
};
