import { modelMenu, modelTrigger, VOICE_END } from './controller.ts';
import { watchNewChatGesture } from '../tools/sidebar.ts';
import {
  ACTIVE_PAGE_ATTRIBUTE,
  COMPOSER_PLACEMENT_ATTRIBUTE,
  COMPOSER_SELECTOR,
  EDITOR_SELECTOR,
  TURN_SELECTOR,
} from '../page.ts';

const MODEL_SURFACE = [
  COMPOSER_SELECTOR,
  'button[data-composer-navigation-target="reasoning"]',
  '[role="menu"][data-radix-menu-content]',
  '[data-reasoning-slider]',
  '[data-composer-voice-start]',
  VOICE_END,
].join(', ');
const COMPOSER_CONTENT = EDITOR_SELECTOR + ', [data-dictation-recording-controls]';
const MUTATION_CONTEXT = MODEL_SURFACE + ', ' + COMPOSER_CONTENT;

/** 捕捉官网原生模型选项和 Power 的操作。打开菜单本身不代表要解除已选预设。 */
export function isNativeModelControl(doc: Document, target: EventTarget | null): boolean {
  if (!target || !('closest' in target)) return false;
  const element = target as Element;
  const row = element.closest(
    '[data-reasoning-slider], [role="menuitemradio"][data-radix-collection-item]',
  );
  return !!row && !!modelMenu(doc)?.contains(row);
}

/** 菜单可能在 body 的 portal 中。忽略聊天正文的逐字更新和工具箱自己的菜单变更。 */
function affectsModelSurface(mutation: MutationRecord): boolean {
  const target =
    mutation.target.nodeType === 1 ? (mutation.target as Element) : mutation.target.parentElement;
  if (target?.closest(TURN_SELECTOR) || target?.closest('[data-toolbox-model-ui]')) return false;
  if (mutation.type === 'attributes') {
    return mutation.attributeName === ACTIVE_PAGE_ATTRIBUTE || !!target?.matches(MODEL_SURFACE);
  }
  // 录音器和编辑器都在表单内，转录更新和输入会反复替换文字及行内节点。
  // 最近的语义容器若是正文，只需检查这批增删的节点里有没有真正的模型控件。
  const owner = target?.closest(MUTATION_CONTEXT);
  if (owner && !owner.matches(COMPOSER_CONTENT)) return true;
  return [...mutation.addedNodes, ...mutation.removedNodes].some((node) => {
    if (node.nodeType !== 1) return false;
    const el = node as Element;
    return (
      !el.hasAttribute('data-toolbox-model-ui') &&
      (el.matches(MODEL_SURFACE) || !!el.querySelector(MODEL_SURFACE))
    );
  });
}

/** 合并同一帧的模型控件更新。 */
export function watchModelSurface(
  doc: Document,
  signal: AbortSignal,
  update: () => boolean | void,
  newChat?: () => void,
): void {
  const view = doc.defaultView;
  if (!view || signal.aborted) return;
  let frame: number | null = null;
  let retry: number | null = null;
  let attempt = 0;
  // 首屏按钮经常先于 React 控制器就绪。后者可能只更新组件属性，没有第二次 DOM 变更。
  // 更新方返回 false 才在这一轮补读，读到目录立即停止，菜单长期不可用也不会常驻轮询。
  const delays = [80, 200, 450, 900, 1800, 3500];
  const check = (): void => {
    frame = null;
    if (signal.aborted || update() !== false || attempt >= delays.length) return;
    retry = view.setTimeout(() => {
      retry = null;
      frame = view.requestAnimationFrame(check);
    }, delays[attempt++]);
  };
  const schedule = () => {
    if (signal.aborted) return;
    if (retry !== null) view.clearTimeout(retry);
    retry = null;
    attempt = 0;
    if (frame === null) frame = view.requestAnimationFrame(check);
  };
  const observer = new view.MutationObserver((mutations) => {
    if (mutations.some(affectsModelSurface)) schedule();
  });
  observer.observe(doc.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [
      'aria-expanded',
      'aria-checked',
      'aria-pressed',
      'aria-disabled',
      'disabled',
      'data-selected-reasoning-effort',
      COMPOSER_PLACEMENT_ATTRIBUTE,
      ACTIVE_PAGE_ATTRIBUTE,
    ],
  });
  view.addEventListener('popstate', schedule, { signal });
  if (newChat) {
    watchNewChatGesture(doc, signal, (event) => {
      if (
        event instanceof view.MouseEvent &&
        (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      )
        return;
      if (event instanceof view.KeyboardEvent && event.repeat) return;
      newChat();
      schedule();
    });
  }
  doc.addEventListener(
    'focusin',
    (event) => {
      if (event.target === modelTrigger(doc)) schedule();
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      if (frame !== null) view.cancelAnimationFrame(frame);
      if (retry !== null) view.clearTimeout(retry);
    },
    { once: true },
  );
  schedule();
}
