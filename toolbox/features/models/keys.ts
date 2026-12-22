import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import type { SettingField } from '../../core/options.ts';
import { matchesChord, matchesShortcut } from '../../core/shortcuts.ts';
import type { ModelSelection } from '../../site/models/levels.ts';
import { onReservedModelKey, reservedModelBindings } from './reserved-keys.ts';

export type ShortcutAction = { step: 1 | -1 } | { pick: ModelSelection; label: string };

const steps = [
  {
    key: 'model.lower',
    label: tr('模型降一档'),
    defaultValue: reservedModelBindings.lower,
    action: { step: -1 },
  },
  {
    key: 'model.raise',
    label: tr('模型升一档（不会升到 Pro）'),
    defaultValue: reservedModelBindings.raise,
    action: { step: 1 },
  },
] as const;

/** 数字键直选的三个档位。改键名会让用户改过的按键失效。 */
const picks = [
  {
    key: 'model.pick.luna',
    label: '6 Luna Medium',
    version: '6 Luna',
    model: 'gpt-6-luna-wm',
    effort: 'standard',
  },
  {
    key: 'model.pick.sol-medium',
    label: '6.2 Sol Medium',
    version: '6.2',
    model: 'gpt-6-2-thinking-wm',
    effort: 'standard',
  },
  {
    key: 'model.pick.sol-xhigh',
    label: '6.2 Sol Extra High',
    version: '6.2',
    model: 'gpt-6-2-thinking-wm',
    effort: 'xhigh',
  },
] as const;

const bindings: readonly {
  key: string;
  label: string;
  defaultValue: string;
  action: ShortcutAction;
}[] = [
  ...steps,
  ...picks.map(({ key, label, version, model, effort }, index) => ({
    key,
    label: tr('选择 {0}', label),
    defaultValue: `Alt+Digit${index + 1},Alt+Numpad${index + 1}`,
    action: { pick: { version, model, effort }, label },
  })),
];

export const modelFields: readonly SettingField[] = bindings.map(
  ({ key, label, defaultValue }) => ({
    kind: 'shortcut',
    key,
    label,
    defaultValue,
  }),
);

/** 在工具箱自己的输入框里按下组合键表示正在录制，不能同时改变模型。 */
function insideToolboxField(ctx: FeatureContext, event: KeyboardEvent): boolean {
  return event
    .composedPath()
    .some(
      (node) =>
        node instanceof ctx.win.HTMLElement &&
        (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') &&
        node.getRootNode() instanceof ctx.win.ShadowRoot,
    );
}

/** run 返回 false 表示当前页面没有可调的模型，把按键还给网页。 */
export function registerModelKeys(
  ctx: FeatureContext,
  run: (action: ShortcutAction) => boolean,
): void {
  const current = (index: number) =>
    ctx.settings.get(bindings[index]!.key, bindings[index]!.defaultValue);
  const find = (matches: (spec: string) => boolean) => {
    const index = bindings.findIndex((_, i) => matches(current(i)));
    return bindings[index]?.action;
  };
  ctx.onCleanup(
    onReservedModelKey(ctx.doc, (chord) => {
      const action = find((spec) => matchesChord(chord, spec));
      return !!action && run(action);
    }),
  );
  ctx.doc.addEventListener(
    'keydown',
    (event) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      const action = find((spec) => matchesShortcut(event, spec));
      if (!action || insideToolboxField(ctx, event) || !run(action)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true, signal: ctx.signal },
  );
}
