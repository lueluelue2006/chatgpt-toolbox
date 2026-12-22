import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { COMPOSER_SELECTOR } from '../../site/page.ts';
import { hasNativeDialog } from '../../site/tools/branch-menu.ts';

/** 目标标签先加载原对话。分支就绪前暂时藏起输入框，避免用户看见旧输入框就开始回复原对话。 */
export function branchProgress(ctx: FeatureContext, cancel: () => void) {
  const { doc, win } = ctx;
  const events = new win.AbortController();
  const style = doc.createElement('style');
  style.textContent = COMPOSER_SELECTOR + ' { visibility: hidden !important; }';
  const status = doc.createElement('div');
  status.setAttribute('role', 'status');
  status.setAttribute('data-toolbox-branch-progress', '');
  status.textContent = tr('正在从所选回复打开分支…');
  Object.assign(status.style, {
    position: 'fixed',
    insetInline: '0',
    bottom: '1.5rem',
    marginInline: 'auto',
    width: 'max-content',
    maxWidth: '90vw',
    padding: '.5rem 1rem',
    borderRadius: '1rem',
    background: 'Canvas',
    color: 'CanvasText',
    border: '1px solid GrayText',
    font: 'inherit',
    zIndex: '40',
    pointerEvents: 'none',
  });
  (doc.head ?? doc.documentElement).append(style);
  (doc.body ?? doc.documentElement).append(status);
  doc.addEventListener(
    'keydown',
    (event) => {
      if (!event.isTrusted || hasNativeDialog(doc)) return;
      if (event.key === 'Escape') cancel();
      else if (
        event.key === 'Enter' &&
        (event.metaKey ||
          event.ctrlKey ||
          (event.target instanceof win.Element && event.target.closest('[role="menu"]')))
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    { capture: true, signal: events.signal },
  );
  return () => {
    events.abort();
    style.remove();
    status.remove();
  };
}
