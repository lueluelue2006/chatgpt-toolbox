import { tr } from './i18n.ts';
import type { Feature, FeatureContext } from './feature.ts';
import { errorText, type Journal } from './journal.ts';
import { createScope, type Scope } from './scope.ts';
import { scopedSettings, type Settings } from './settings.ts';
import type { PanelAction, PanelFeature, PanelField } from './controls.ts';

interface Slot {
  feature: Feature;
  enabled: boolean;
  state: PanelFeature['state'];
  scope?: Scope;
  context?: FeatureContext;
}

interface HostOptions {
  win: Window & typeof globalThis;
  root: Scope;
  settings: Settings;
  journal: Journal;
  announce(message: string): void;
  changed(): void;
}

export const switchKey = (id: string) => 'toolbox.enabled.' + id;

export function createHost(features: readonly Feature[], options: HostOptions) {
  const { settings, root, journal, announce } = options;
  const slots = new Map<string, Slot>();
  for (const feature of features) {
    if (slots.has(feature.id)) throw new Error(tr('重复的工具箱功能编号：{0}', feature.id));
    slots.set(feature.id, { feature, enabled: false, state: 'off' });
  }

  function start(): void {
    // 先绑定整组的清理；即使某个功能初始化抛错，已开启的功能也都有明确的结束位置。
    root.own(() => {
      for (const slot of slots.values()) stopSlot(slot);
    });
    for (const slot of slots.values()) {
      const update = () => syncSlot(slot, options);
      try {
        root.own(settings.watch(switchKey(slot.feature.id), update));
        update();
      } catch (error) {
        slot.state = 'failed';
        journal.report(slot.feature.id, tr('读取功能设置'), errorText(error));
      }
    }
  }

  function setEnabled(id: string, enabled: boolean): void {
    if (root.signal.aborted || !slots.has(id)) return;
    try {
      settings.set(switchKey(id), enabled);
    } catch (error) {
      journal.report(id, tr('保存功能开关'), errorText(error));
      announce(tr('保存功能开关失败，请查看诊断。'));
    }
  }

  return {
    start,
    setEnabled,
    features: (): PanelFeature[] =>
      [...slots.values()].map(({ feature, enabled, state }) => ({
        id: feature.id,
        name: feature.name,
        ...(feature.description === undefined ? {} : { description: feature.description }),
        enabled,
        state,
      })),
    fields: (): PanelField[] =>
      features.flatMap((feature) =>
        (feature.fields ?? []).map((field) => ({
          ...field,
          featureId: feature.id,
          featureName: feature.name,
        })),
      ),
    actions: (): PanelAction[] =>
      [...slots.values()].flatMap(({ feature, state }) =>
        (feature.actions ?? []).map(({ id, label }) => ({
          featureId: feature.id,
          id,
          label,
          enabled: state === 'on',
        })),
      ),
    runAction: (featureId: string, actionId: string) =>
      invoke(slots.get(featureId), actionId, options),
  };
}

function syncSlot(slot: Slot, options: HostOptions): void {
  const fallback = slot.feature.defaultEnabled ?? true;
  const value = options.settings.get<unknown>(switchKey(slot.feature.id), fallback);
  const enabled = typeof value === 'boolean' ? value : fallback;
  if (slot.enabled === enabled) return;
  slot.enabled = enabled;
  if (enabled) startSlot(slot, options);
  else stopSlot(slot);
  options.changed();
}

function invoke(slot: Slot | undefined, actionId: string, options: HostOptions): void {
  if (!slot || options.root.signal.aborted) return;
  const action = slot.feature.actions?.find(({ id }) => id === actionId);
  if (!action) return;
  if (!slot.context || slot.state !== 'on') {
    options.announce(tr('请先开启「{0}」。', slot.feature.name));
    return;
  }
  const failed = (error: unknown) => {
    options.journal.report(slot.feature.id, action.label, errorText(error));
    options.announce(tr('「{0}」未完成，详见诊断。', action.label));
  };
  try {
    void Promise.resolve(action.run(slot.context)).catch(failed);
  } catch (error) {
    failed(error);
  }
}

function stopSlot(slot: Slot): void {
  delete slot.context;
  slot.state = 'off';
  const previous = slot.scope;
  delete slot.scope;
  previous?.end();
}

function startSlot(slot: Slot, options: HostOptions): void {
  const { win, journal, settings, announce } = options;
  const { id } = slot.feature;
  const scope = createScope(
    () => new win.AbortController(),
    (error) => journal.report(id, tr('功能清理'), errorText(error)),
  );
  const context: FeatureContext = {
    win,
    doc: win.document,
    signal: scope.signal,
    onCleanup: scope.own,
    settings: scopedSettings(settings, scope, (error) =>
      journal.report(id, tr('设置变更'), errorText(error)),
    ),
    notify: (message) => {
      if (!scope.signal.aborted) announce(message);
    },
    report: (area, message) => {
      if (!scope.signal.aborted) journal.report(id, area, message);
    },
    diagnose: (area, ok, detail) => {
      if (!scope.signal.aborted) journal.diagnose(id, area, ok, detail);
    },
  };
  slot.scope = scope;
  slot.context = context;
  slot.state = 'on';
  try {
    const cleanup = slot.feature.start(context);
    if (cleanup) scope.own(cleanup);
  } catch (error) {
    // 初始化可能在注册监听之后失败。释放这一次创建的资源，其他功能继续正常使用。
    if (slot.scope === scope) {
      stopSlot(slot);
      slot.state = 'failed';
    } else scope.end();
    journal.report(id, tr('启动'), errorText(error));
  }
}
