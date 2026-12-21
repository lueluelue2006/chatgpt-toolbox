import { committedFiber } from '../react.ts';

/** 侧栏里的历史记录列表。固定侧栏和窄窗口的弹出侧栏内部结构相同。 */
export const SIDEBAR = '[data-sidebar-navigation-root]';
const FRAME_STATE = '[data-app-shell-sidebar-open]';
const TOGGLE = 'button[data-app-shell-sidebar-toggle][aria-controls="app-shell-sidebar"]';
/** 外壳和开关分批挂载，展开状态记在外壳的属性上。 */
export const SIDEBAR_MOUNT = `${FRAME_STATE},${TOGGLE}`;
export const SIDEBAR_STATE_ATTRIBUTE = 'data-app-shell-sidebar-open';
/**
 * 收起后左边只剩一列图标，官网在图标底下垫了一个占满整列的透明“展开侧栏”按钮，
 * 点到任何空白处都会展开。最上面那个看得见的图标是另一个按钮，不在这里面。
 */
export const RAIL_BLANK =
  '[data-app-navigation-rail] > button[aria-controls="app-shell-sidebar"]:not([data-app-shell-sidebar-toggle])';

const NEW_CHAT_ACTION = 'button[data-initial-home-action="new-chat"]';
const NEW_CHAT_NAME = /^(?:New chat(?: outside a project)?|New conversation|新建对话|新建聊天)$/iu;

/** 官网同时挂着标题栏、面板和图标列各自的开关，只有当前这一套可见。 */
function visibleToggle(doc: Document): HTMLButtonElement | null {
  return (
    [...doc.querySelectorAll<HTMLButtonElement>(TOGGLE)].find((button) =>
      button.checkVisibility(),
    ) ?? null
  );
}

/**
 * 收起侧栏，返回是否已经收起。服务器先送来静态页面，React 接管之前点击没有效果，
 * 此时返回 false，由调用方稍后再试。
 */
export function collapseSidebar(doc: Document): boolean {
  const toggle = visibleToggle(doc);
  if (!toggle || !committedFiber(toggle)) return false;
  if (doc.querySelector(FRAME_STATE)?.getAttribute(SIDEBAR_STATE_ATTRIBUTE) === 'false')
    return true;
  if (toggle.getAttribute('aria-expanded') === 'true') toggle.click();
  return false;
}

export function isSidebarToggle(doc: Document, target: EventTarget | null): boolean {
  return target instanceof doc.defaultView!.Element && !!target.closest(TOGGLE);
}

/** 图标列和面板里的新建按钮带有动作标记，项目外新建等入口只有名称。正文里的同名按钮不算。 */
export function isNewChatControl(doc: Document, target: EventTarget | null): boolean {
  if (!(target instanceof doc.defaultView!.Element)) return false;
  const button = target.closest('button,a');
  if (!button || button.closest('[data-turn-key],form')) return false;
  return (
    button.matches(NEW_CHAT_ACTION) ||
    NEW_CHAT_NAME.test((button.getAttribute('aria-label') || button.textContent).trim())
  );
}

/** 首页再次新建时网址和输入框都可能不变。只观察真实手势，由各功能决定是否需要处理。 */
export function watchNewChatGesture(
  doc: Document,
  signal: AbortSignal,
  handle: (event: MouseEvent | KeyboardEvent) => void,
): void {
  const win = doc.defaultView!;
  const options = { capture: true, signal };
  win.addEventListener(
    'keydown',
    (e) => {
      if (e.isTrusted && (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === 'KeyO')
        handle(e);
    },
    options,
  );
  win.addEventListener(
    'click',
    (e) => {
      if (e.isTrusted && isNewChatControl(doc, e.target)) handle(e);
    },
    options,
  );
}
