import type { FeatureContext } from '../../core/feature.ts';
import { composer } from '../../site/page.ts';
import { actionButton } from '../../site/sending.ts';

/** 填入后先等官网自己的 React 提交产生可用按钮。定时器抵达时仍先检查控件，兼容后台节流。 */
export function awaitButton(
  ctx: FeatureContext,
  kind: 'send' | 'steer',
  valid: () => boolean,
): Promise<HTMLButtonElement | null> {
  return new Promise((resolve) => {
    const scope = composer(ctx.doc);
    if (!scope || ctx.signal.aborted) {
      resolve(null);
      return;
    }
    const watch = new ctx.win.MutationObserver(() => check(false));
    const timer = ctx.win.setTimeout(() => check(true), 2500);
    function stop(value: HTMLButtonElement | null): void {
      ctx.win.clearTimeout(timer);
      watch.disconnect();
      ctx.signal.removeEventListener('abort', abort);
      resolve(value);
    }
    function abort(): void {
      stop(null);
    }
    function check(end: boolean): void {
      if (!valid()) {
        stop(null);
        return;
      }
      const button = actionButton(ctx.doc, kind);
      if (button || end) stop(button);
    }
    watch.observe(scope, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'aria-label', 'type'],
    });
    ctx.signal.addEventListener('abort', abort, { once: true });
    check(false);
  });
}
