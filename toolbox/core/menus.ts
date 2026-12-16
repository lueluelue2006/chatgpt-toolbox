import type { Feature } from './feature.ts';
import type { PanelApi } from './controls.ts';
import { addMenu } from './gm.ts';
import { switchKey } from './host.ts';
import type { Scope } from './scope.ts';

/** 油猴菜单直接显示当前状态。每个开关只订阅自己的设置，流式输出和诊断刷新不会重建菜单。 */
export function installMenus(
  features: readonly Feature[],
  api: PanelApi,
  root: Scope,
  panel: () => void,
) {
  for (const feature of features) {
    for (const action of feature.actions ?? []) {
      if (action.menu) root.own(addMenu(action.label, () => api.runAction(feature.id, action.id)));
    }
  }
  function toggle(label: string, key: string, fallback: boolean, set: (next: boolean) => void) {
    let remove: () => void = () => {};
    const install = () => {
      const enabled = api.settings.get(key, fallback);
      remove();
      remove = addMenu(label + '：' + (enabled ? '已开启 → 关闭' : '已关闭 → 开启'), () =>
        set(!api.settings.get(key, fallback)),
      );
    };
    install();
    root.own(api.settings.watch(key, install));
    root.own(() => remove());
  }
  for (const feature of features) {
    if (feature.id === 'sending') {
      for (const field of feature.fields ?? [])
        if (field.kind === 'boolean') {
          toggle(field.label, field.key, field.defaultValue, (next) =>
            api.settings.set(field.key, next),
          );
        }
    } else {
      toggle(feature.name, switchKey(feature.id), feature.defaultEnabled ?? true, (next) =>
        api.setEnabled(feature.id, next),
      );
    }
  }
  root.own(addMenu('工具箱设置与诊断…', panel));
}
