import { tr } from '../core/i18n.ts';
import { button, element } from './dom.ts';
import type { PanelApi, PanelFeature } from './model.ts';

interface FeatureRow {
  element: HTMLElement;
  update(feature: PanelFeature, actions: ReturnType<PanelApi['actions']>): void;
}

function createRow(doc: Document, api: PanelApi, id: string, close: () => void): FeatureRow {
  const row = element(doc, 'li', '', 'feature');
  const label = element(doc, 'label', '', 'switch-row');
  const name = element(doc, 'span', '', 'feature-name');
  const input = element(doc, 'input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.addEventListener('change', () => api.setEnabled(id, input.checked));
  label.append(name, input);

  const description = element(doc, 'p', '', 'description');
  description.id = 'toolbox-detail-' + id;
  const failure = element(doc, 'p', tr('启动失败，可在诊断页查看。'), 'failure');
  failure.id = 'toolbox-failure-' + id;
  const actions = element(doc, 'div', '', 'actions');
  row.append(label, description, failure, actions);
  const buttons = new Map<string, HTMLButtonElement>();

  return {
    element: row,
    update(feature, available) {
      name.textContent = feature.name;
      input.checked = feature.enabled;
      description.textContent = feature.description ?? '';
      description.hidden = !feature.description;
      failure.hidden = feature.state !== 'failed';
      input.setAttribute(
        'aria-describedby',
        [description, failure]
          .filter((node) => !node.hidden)
          .map((node) => node.id)
          .join(' '),
      );
      // 用现有按钮更新禁用状态。跨标签页的开关更新不会夺走键盘焦点。
      for (const [actionId, node] of buttons) {
        if (!available.some((action) => action.id === actionId)) {
          node.remove();
          buttons.delete(actionId);
        }
      }
      for (const action of available) {
        let node = buttons.get(action.id);
        if (!node) {
          node = button(doc, action.label, () => {
            // 设置使用原生模态框，先交还焦点，功能自己的界面才能正常响应。
            close();
            api.runAction(id, action.id);
          });
          buttons.set(action.id, node);
          actions.append(node);
        }
        node.textContent = action.label;
        node.disabled = !action.enabled;
      }
      actions.hidden = !available.length;
    },
  };
}

export function featureList(
  doc: Document,
  api: PanelApi,
  parent: HTMLElement,
  close: () => void,
): () => void {
  const list = element(doc, 'ul', '', 'feature-list');
  const empty = element(doc, 'p', tr('尚无已登记的功能。'), 'empty');
  parent.append(list, empty);
  const rows = new Map<string, FeatureRow>();
  return () => {
    const features = api.features();
    const actions = api.actions();
    const ids = new Set(features.map((feature) => feature.id));
    for (const [id, row] of rows) {
      if (ids.has(id)) continue;
      row.element.remove();
      rows.delete(id);
    }
    for (const feature of features) {
      let row = rows.get(feature.id);
      if (!row) {
        row = createRow(doc, api, feature.id, close);
        rows.set(feature.id, row);
        list.append(row.element);
      }
      row.update(
        feature,
        actions.filter((action) => action.featureId === feature.id),
      );
    }
    empty.hidden = features.length > 0;
  };
}
