import type { FeatureContext } from '../../core/feature.ts';

/**
 * 判断一次按键是否属于输入法选词。中文确认候选词的 Enter 可能早于 compositionend，
 * 也可能紧随其后，因此还要看结束的时刻，直到这颗 Enter 松开。
 */
export function installComposition(ctx: FeatureContext): (event: KeyboardEvent) => boolean {
  const { doc, win } = ctx;
  let composing: EventTarget | null = null;
  let ended: EventTarget | null = null;
  let endTime = 0;
  const options = { capture: true, signal: ctx.signal };
  doc.addEventListener(
    'compositionstart',
    (event) => {
      composing = event.target;
      ended = null;
    },
    options,
  );
  doc.addEventListener(
    'compositionend',
    (event) => {
      composing = null;
      ended = event.target;
      endTime = win.performance.now();
    },
    options,
  );
  doc.addEventListener(
    'keyup',
    (event) => {
      if (event.key === 'Enter') ended = null;
    },
    options,
  );
  return (event) =>
    event.isComposing ||
    event.keyCode === 229 ||
    (!!composing && event.target === composing) ||
    (event.key === 'Enter' && event.target === ended && win.performance.now() - endTime < 45);
}
