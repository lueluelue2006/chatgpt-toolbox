import { recordCapturedChord } from '../../core/shortcuts.ts';

export const reservedModelBindings = {
  lower: 'Meta+KeyI,Meta+KeyU',
  raise: 'Meta+KeyO,Meta+KeyP',
} as const;

const reservedCodes = new Set(
  Object.values(reservedModelBindings).flatMap((row) =>
    row.split(',').map((chord) => chord.slice('Meta+'.length)),
  ),
);
type Receiver = (chord: string) => boolean;
const receivers = new WeakMap<Document, Set<Receiver>>();

/** 功能开启期间注册接收者。第一个能处理的接收者只执行一次。 */
export function onReservedModelKey(doc: Document, receive: Receiver): () => void {
  const group = receivers.get(doc) ?? new Set<Receiver>();
  group.add(receive);
  receivers.set(doc, group);
  return () => {
    group.delete(receive);
    if (!group.size && receivers.get(doc) === group) receivers.delete(doc);
  };
}

function modelKeyCode(e: KeyboardEvent): string | null {
  let code = e.code;
  if (!code || code === 'Unidentified') code = 'Key' + e.key.toUpperCase();
  return reservedCodes.has(code) ? code : null;
}

const dialogs = 'dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
const modalOrPrivate =
  dialogs +
  ',input[type="password"],input[autocomplete~="one-time-code"],[data-toolbox-panel-root],[data-toolbox-ui="keyboard-bridge"]';

function inProtectedControl(win: Window & typeof globalThis, path: EventTarget[]): boolean {
  if (path.some((node) => node instanceof win.Element && node.matches(modalOrPrivate))) return true;
  const doc = win.document;
  if (path[0] !== doc.body && path[0] !== doc.documentElement && path[0] !== doc) return false;
  // 弹窗挂载或重绘时焦点可能暂时回到正文；这时也不能调到背后的模型。
  return [...doc.querySelectorAll(dialogs)].some((node) => node.checkVisibility());
}

function captureKeys(
  win: Window & typeof globalThis,
  signal: AbortSignal,
  dispatch: (chord: string) => void,
  frameInDialog: () => boolean,
): void {
  // macOS 可以先松开 Command，有时还会省略字母的 keyup。下一次普通 keydown 必须照常输入。
  const held = new Set<string>();
  const capture = (e: KeyboardEvent) => {
    const code = modelKeyCode(e);
    if (!code) return;
    const exact = e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey;
    const continuation = e.type !== 'keydown' && held.has(code);
    if (e.type === 'keyup') held.delete(code);
    if (!exact && !continuation) {
      if (e.type === 'keydown') held.delete(code);
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    held.add(code);
    if (e.repeat || e.isComposing || e.keyCode === 229) return;
    const chord = 'Meta+' + code;
    const path = e.composedPath();
    if (recordCapturedChord(path, chord) || inProtectedControl(win, path) || frameInDialog())
      return;
    dispatch(chord);
  };
  const options = { capture: true, signal };
  win.addEventListener('keydown', capture, options);
  win.addEventListener('keypress', capture, options);
  win.addEventListener('keyup', capture, options);
  win.addEventListener('blur', () => held.clear(), { signal });
}

/** 在 document-start 保留这四个 Command 组合。菜单关闭、功能停用或页面切换期间也取消网页收到的按键。 */
export function reserveModelKeys(win: Window & typeof globalThis, signal: AbortSignal): void {
  const attached = new WeakSet<Document>();
  const dispatch = (chord: string) => {
    for (const receive of receivers.get(win.document) ?? []) if (receive(chord)) break;
  };
  const attach = (doc: Document, frameInDialog: () => boolean) => {
    const view = doc.defaultView;
    if (!view || attached.has(doc) || signal.aborted) return;
    attached.add(doc);
    captureKeys(view, signal, dispatch, frameInDialog);
    // iframe 的键盘事件不会冒泡到顶层。按文档去重，内页重新载入后接管新文档；只使用浏览器允许访问的同源文档。
    const attachFrame = (frame: HTMLIFrameElement) => {
      const child = frame.contentDocument;
      if (child) attach(child, () => !!frame.closest(modalOrPrivate) || frameInDialog());
    };
    doc.addEventListener(
      'load',
      (event) => {
        if (event.target instanceof view.HTMLIFrameElement) attachFrame(event.target);
      },
      { capture: true, signal },
    );
    for (const frame of doc.querySelectorAll('iframe')) attachFrame(frame);
  };
  attach(win.document, () => false);
}
