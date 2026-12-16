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

/** 没有设置过时默认开启。3.9 的关闭偏好保存在网站本地存储，只读继承。 */
function chatChoice(ctx: FeatureContext): boolean {
  const current = ctx.settings.get<unknown>(CHOICES.chat, null);
  if (typeof current === 'boolean') return current;
  try {
    const legacy = ctx.win.localStorage.getItem('cge-scroll-lock-enabled');
    return legacy !== 'false' && legacy !== '0';
  } catch {
    ctx.diagnose('reading.preference', null, '旧阅读偏好暂时无法读取，使用默认值');
    return true;
  }
}

function choice(ctx: FeatureContext, place: Place): boolean {
  if (place === 'chat') return chatChoice(ctx);
  const saved = ctx.settings.get<unknown>(CHOICES.dots, null);
  if (typeof saved === 'boolean') return saved;
  // 4.x 两处共用一个设置。第一次分开时 Dot 沿用当时的状态，写下来以后就不再跟着普通对话变。
  const inherited = chatChoice(ctx);
  ctx.settings.set(CHOICES.dots, inherited);
  return inherited;
}

const readingLock: Feature = {
  id: 'reading-lock',
  name: '阅读锁',
  description:
    '生成时停在正在读的文字。可以手动滚动、跳转或点击「到底部」，再锁住新的位置。Dot 和普通对话分别记住开关。',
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
      if (!value) ctx.diagnose('reading.position', null, '阅读锁已关闭，使用网站的滚动行为');
    }

    // 两处都在启动时确定初值，否则先改普通对话，Dot 第一次打开时会继承改动后的状态。
    const initial = { chat: choice(ctx, 'chat'), dots: choice(ctx, 'dots') };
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
    apply(initial[place]);
  },
};

export default readingLock;
