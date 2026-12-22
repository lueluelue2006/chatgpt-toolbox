import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { captureActiveIdentity, readActiveScope, watchActiveScope } from '../../storage/account.ts';
import {
  KEYBOARD_PATH,
  forgetCachedBindings,
  readVisibleBindings,
  rememberBindings,
} from '../../site/input/keymap.ts';
import { watchKeyboardAccount } from '../../site/input/keyboard-scope.ts';
import { nativeKeyboardRows } from '../../site/input/native-preset.ts';
import { createNativeRestore } from './native-restore.ts';

function controls(ctx: FeatureContext, change: (undo: boolean) => Promise<void>): HTMLElement {
  const { doc } = ctx;
  const section = doc.createElement('section');
  section.dataset.toolboxUi = 'keyboard-bridge';
  section.style.cssText = 'display:block;padding-block:12px';
  const editor = doc.createElement('div');
  editor.dataset.toolboxKeyboard = 'inline';
  section.append(editor);
  const add = (label: string, run: () => void) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.cssText =
      'border:1px solid GrayText;border-radius:6px;padding:5px 9px;background:Canvas;color:CanvasText;font:inherit;cursor:pointer';
    button.addEventListener('click', run);
    section.append(button);
  };
  add(tr('应用官网快捷键预设'), () => {
    void change(false);
  });
  add(tr('撤销上次官网预设'), () => {
    void change(true);
  });
  return section;
}

export function installKeyboardSettings(ctx: FeatureContext): void {
  const { doc, win } = ctx;
  const change = createNativeRestore(ctx);
  let section: HTMLElement | null = null;
  const clear = () => {
    section
      ?.querySelector('[data-toolbox-keyboard]')
      ?.dispatchEvent(new win.Event('chatgpt-toolbox:unmount-shortcuts'));
    section?.remove();
    section = null;
  };
  function mount(): void {
    if (doc.location.pathname !== KEYBOARD_PATH) {
      clear();
      return;
    }
    const bindings = readVisibleBindings(doc);
    if (bindings) rememberBindings(doc, bindings);
    if (section?.isConnected) return;
    const anchor = nativeKeyboardRows(doc).at(-1);
    if (!anchor) return;
    clear();
    section = controls(ctx, change);
    anchor.after(section);
    section
      .querySelector('[data-toolbox-keyboard]')
      ?.dispatchEvent(new win.Event('chatgpt-toolbox:mount-shortcuts', { bubbles: true }));
  }
  const observer = new win.MutationObserver(() => {
    if (section || doc.location.pathname === KEYBOARD_PATH) mount();
  });
  observer.observe(doc.documentElement, { childList: true, subtree: true, characterData: true });
  const account = watchKeyboardAccount(
    doc,
    {
      capture: captureActiveIdentity,
      read: readActiveScope,
      watch: watchActiveScope,
    },
    { changed: mount, error: (e) => ctx.report(tr('官网快捷键账户'), String(e)) },
  );
  win.addEventListener('storage', (event) => forgetCachedBindings(doc, event), {
    signal: ctx.signal,
  });
  ctx.onCleanup(() => {
    account();
    observer.disconnect();
    clear();
  });
  mount();
}
