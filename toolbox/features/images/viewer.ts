import type { FeatureContext } from '../../core/feature.ts';
import type { Photo } from '../../site/images/photos.ts';
import { createGalleryDialog, type GalleryCommand } from './dialog.ts';
import { connectSurface } from './surface.ts';
import { imageKey, type ImageKey } from './keys.ts';

function returnFocus(target: HTMLElement | null): void {
  if (!target?.isConnected) return;
  const temporary = target.tabIndex < 0 && !target.hasAttribute('tabindex');
  if (temporary) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  if (temporary) {
    const restore = () => {
      if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
    };
    if (target.ownerDocument.activeElement === target)
      target.addEventListener('blur', restore, { once: true });
    else restore();
  }
}

function bindGalleryKeys(
  ctx: FeatureContext,
  dialog: HTMLDialogElement,
  commands: Record<GalleryCommand, () => void>,
  surface: ReturnType<typeof connectSurface>,
  signal: AbortSignal,
): void {
  const keys: Record<ImageKey, () => void> = {
    larger: commands.larger,
    smaller: commands.smaller,
    reset: commands.reset,
    right: () => (surface.fitted ? commands.next() : surface.pan(-72, 0)),
    left: () => (surface.fitted ? commands.previous() : surface.pan(72, 0)),
    down: () => surface.pan(0, -72),
    up: () => surface.pan(0, 72),
  };
  function handleKey(e: KeyboardEvent) {
    const binding = imageKey(ctx, e);
    const fixed = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
    const action = binding
      ? keys[binding]
      : fixed && e.key === 'Escape'
        ? commands.close
        : fixed && e.key === 'PageUp'
          ? commands.previous
          : fixed && e.key === 'PageDown'
            ? commands.next
            : null;
    if (!action) {
      // 官网重挂输入框时可能把焦点移出顶层对话框。此时打字不能落进原先的草稿。
      if (
        !e.composedPath().includes(dialog) &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete')
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        dialog
          .querySelector<HTMLButtonElement>('button:not([hidden])')
          ?.focus({ preventScroll: true });
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    action();
  }
  // 原生键盘事件会穿过 Shadow DOM。辅助输入也可能只分派到 dialog 自身。
  ctx.win.addEventListener('keydown', handleKey, { signal, capture: true });
  dialog.addEventListener('keydown', handleKey, { signal, capture: true });
}

/** 对话框留在浏览器顶层。退出时官网图片、链接和编辑器都还是原来的节点。 */
export function openGallery(
  ctx: FeatureContext,
  photos: readonly Photo[],
  index: number,
  origin: HTMLElement | null,
  closed: () => void,
): () => void {
  const local = new ctx.win.AbortController();
  const ui = createGalleryDialog(ctx.doc);
  const { signal } = local;
  let current = index;
  function dispose() {
    if (signal.aborted) return;
    local.abort();
    if (ui.dialog.open) ui.dialog.close();
    ui.host.remove();
    returnFocus(origin);
    closed();
  }
  ctx.doc.body.append(ui.host);
  try {
    ui.dialog.showModal();
    const surface = connectSurface(ctx, ui, signal, dispose);
    const show = (at: number) => {
      const photo = photos[at];
      if (!photo) return;
      current = at;
      ui.previous.hidden = at === 0;
      ui.next.hidden = at === photos.length - 1;
      ui.position.hidden = photos.length === 1;
      ui.position.value = `${at + 1} / ${photos.length}`;
      surface.select(photo);
    };
    const commands: Record<GalleryCommand, () => void> = {
      previous: () => show(current - 1),
      next: () => show(current + 1),
      smaller: () => surface.scale(1 / 1.25),
      larger: () => surface.scale(1.25),
      reset: surface.reset,
      close: dispose,
    };
    ui.dialog.addEventListener(
      'click',
      (e) => {
        const command = (e.target as HTMLElement).closest<HTMLButtonElement>('button')?.dataset
          .command;
        if (command && Object.hasOwn(commands, command)) commands[command as GalleryCommand]();
      },
      { signal },
    );
    bindGalleryKeys(ctx, ui.dialog, commands, surface, signal);
    ui.dialog.addEventListener('keydown', (e) => e.stopPropagation(), { signal });
    ui.dialog.addEventListener(
      'cancel',
      (e) => {
        e.preventDefault();
        dispose();
      },
      { signal },
    );
    ui.dialog.addEventListener('close', dispose, { signal });
    ctx.win.addEventListener('pagehide', dispose, { signal });
    ctx.win.addEventListener('popstate', dispose, { signal });
    ui.close.focus({ preventScroll: true });
    show(index);
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
