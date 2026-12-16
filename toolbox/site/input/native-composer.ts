import { composer, editor } from '../page.ts';
import { committedProps } from '../react.ts';

interface ComposerController {
  view: { dom: HTMLElement; isDestroyed?: boolean };
  addSubmitHandler?(handler: unknown): unknown;
  eventEmitter?: { emit(name: 'submit', event: KeyboardEvent): void };
  submitReady?: boolean;
}

/** 提交和恢复必须归属当前表单的 ProseMirror 实例。首页和会话可能短暂同时挂载。 */
function currentController(doc: Document): ComposerController | null {
  const form = composer(doc),
    field = editor(doc);
  if (!form || !field) return null;
  for (const props of committedProps(form)) {
    const c = props.composerController as ComposerController | undefined;
    if (c?.view?.dom === field && !c.view.isDestroyed) return c;
  }
  return null;
}

/** 官网的 Mod-Enter 把原始按键交给编辑器提交，同时清除首页草稿。
 * 改用 button.click() 时，消息可能已经发出，官网仍会在下次新建聊天时恢复原文。
 * 返回 true 表示编辑器已接手按键，调用方应结束处理，避免重复提交。 */
export function submitComposerKey(doc: Document, event: KeyboardEvent): boolean {
  if (!event.isTrusted || event.repeat || event.isComposing || event.keyCode === 229) return false;
  const controller = currentController(doc);
  if (
    !controller?.submitReady ||
    typeof controller.addSubmitHandler !== 'function' ||
    typeof controller.eventEmitter?.emit !== 'function'
  )
    return false;
  controller.eventEmitter.emit('submit', event);
  return true;
}
