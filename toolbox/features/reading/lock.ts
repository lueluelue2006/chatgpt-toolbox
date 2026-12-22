import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { isDots } from '../../site/page.ts';
import { onRouteChange } from '../../site/route.ts';
import { startHolding } from './hold.ts';
import { mountLockButton } from './lock-button.ts';

/** 普通对话和 Dot 的锁各自独立，改动一边不影响另一边。 */
const CHOICES = {
  chat: 'reading.position-locked',
  dots: 'reading.position-locked.dots',
} as const;
type Place = keyof typeof CHOICES;

const placeOf = (doc: Document): Place => (isDots(doc) ? 'dots' : 'chat');

/** 没有设置过时默认开启。 */
function choice(ctx: FeatureContext, place: Place): boolean {
  const saved = ctx.settings.get<unknown>(CHOICES[place], null);
  return typeof saved === 'boolean' ? saved : true;
}

const readingLock: Feature = {
  id: 'reading-lock',
  name: tr('阅读锁'),
  description: tr(
    '生成时停在正在读的文字。可以手动滚动、跳转或点击「到底部」，再锁住新的位置。Dot 和普通对话分别记住开关。',
  ),
  start(ctx) {
    const { doc, win, signal } = ctx;
    let place = placeOf(doc);
    let locked: boolean | undefined;
    let stop: (() => void) | null = null;
    const show = mountLockButton(ctx, () => {
      const next = !locked;
      // 只有亲手点锁的标签能把此刻的位置当作读者的选择。先应用，再广播设置。
      apply(next, true);
      ctx.settings.set(CHOICES[place], next);
    });

    function apply(value: boolean, chosenHere = false) {
      if (value === locked) return;
      locked = value;
      stop?.();
      stop = value ? startHolding(ctx, chosenHere) : null;
      show(value);
      if (!value) ctx.diagnose('reading.position', null, tr('阅读锁已关闭，使用网站的滚动行为'));
    }

    for (const key of ['chat', 'dots'] as const)
      ctx.onCleanup(
        ctx.settings.watch<boolean>(CHOICES[key], (value) => {
          if (key === place && typeof value === 'boolean') apply(value);
        }),
      );
    onRouteChange(win, signal, () => {
      const next = placeOf(doc);
      if (next === place) return;
      place = next;
      apply(choice(ctx, next));
    });
    ctx.onCleanup(() => stop?.());
    apply(choice(ctx, place));
  },
};

export default readingLock;
