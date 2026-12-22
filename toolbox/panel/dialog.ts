import { tr } from '../core/i18n.ts';
import { diagnosticView } from './diagnostics.ts';
import { button, element } from './dom.ts';
import { featureList } from './feature-list.ts';
import { languagePicker } from './language.ts';
import type { PanelApi } from './model.ts';
import { settingsView } from './settings.ts';
import { panelTabs } from './tabs.ts';

export function openDialog(
  win: Window & typeof globalThis,
  root: ShadowRoot,
  api: PanelApi,
  drafts: Map<string, string>,
  onClose: () => void,
) {
  const doc = win.document;
  const dialog = element(doc, 'dialog');
  dialog.id = 'toolbox-settings';
  dialog.setAttribute('aria-labelledby', 'toolbox-settings-title');
  const header = element(doc, 'header');
  const title = element(doc, 'h1', tr('工具箱设置'));
  title.id = 'toolbox-settings-title';
  const language = languagePicker(doc, api.settings, (message) => {
    status.textContent = message;
    status.hidden = false;
  });
  header.append(
    title,
    element(doc, 'span', api.version, 'version'),
    language,
    button(doc, tr('关闭'), close),
  );
  const tabs = panelTabs(doc);
  const status = element(doc, 'p', '', 'panel-status');
  status.setAttribute('role', 'status');
  status.hidden = true;
  dialog.append(header, tabs.bar, status, ...tabs.views);
  const preferences = settingsView(doc, api, tabs.views[1]!, drafts);
  const refresh = [
    featureList(doc, api, tabs.views[0]!, close),
    preferences.refresh,
    diagnosticView(doc, api, tabs.views[2]!),
  ];
  let disposed = false;
  function update(): void {
    if (!disposed) refresh[tabs.current]?.();
  }
  // 流式响应有时会在一帧内报告多次状态。界面只需呈现这一帧的最后结果。
  let frame: number | null = null;
  const stop = api.subscribe(() => {
    if (disposed || frame !== null) return;
    frame = win.requestAnimationFrame(() => {
      frame = null;
      update();
    });
  });
  function close(): void {
    if (disposed) return;
    disposed = true;
    stop();
    preferences.stop();
    if (frame !== null) win.cancelAnimationFrame(frame);
    if (dialog.open) dialog.close();
    dialog.remove();
    onClose();
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', close);
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      close();
  });
  // 功能的全局快捷键也能通过宿主的 data-toolbox-panel-root 识别设置内的按键。
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  root.append(dialog);
  dialog.showModal();
  tabs.start(update);
  return { close, status, openPreferences: tabs.openPreferences };
}
