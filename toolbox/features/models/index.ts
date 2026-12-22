import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { temporaryChat } from '../../site/input/controls.ts';
import { inTextChat } from '../../site/models.ts';
import { nativeController } from '../../site/models/controller.ts';
import {
  chooseLevel,
  currentLevel,
  nativeLevels,
  sameSelection,
  steppedLevel,
  steps,
  type ModelSelection,
} from '../../site/models/levels.ts';
import { isNativeModelControl, watchModelSurface } from '../../site/models/watch.ts';
import { newChatDefault, saveCurrentAsDefault, useSiteDefault } from './default-level.ts';
import { modelFields, registerModelKeys, type ShortcutAction } from './keys.ts';
import { makeLevelCard } from './level-card.ts';

function start(ctx: FeatureContext): void {
  const { doc, signal } = ctx;
  const fresh = newChatDefault(ctx);
  const card = makeLevelCard(ctx);
  // 连续按键时，较早一次的确认可能更晚返回，只有最后一次可以提示结果。
  let latest = 0;

  /** 大字报出当前档位，需要时附一句说明。读不到当前档位才退回通用提示。 */
  function tell(message: string, note = message): void {
    const state = nativeController(doc);
    const level = state && currentLevel(state);
    if (level) card(level, note);
    else ctx.notify(message);
  }

  function choose(level: ModelSelection, label: string): void {
    const own = ++latest;
    fresh.yield();
    void chooseLevel(doc, level, signal).then((ok) => {
      if (signal.aborted || own !== latest) return;
      if (ok) tell(label, '');
      else tell(tr('官网没有切换到 {0}，请在模型菜单里选择', label));
      ctx.diagnose(
        tr('模型切换'),
        ok,
        ok ? tr('官网已确认 {0}', label) : tr('官网没有确认 {0}', label),
      );
    });
  }

  registerModelKeys(ctx, (action: ShortcutAction) => {
    const state = inTextChat(doc) ? nativeController(doc) : null;
    if (!state || state.blocked) return false;
    const temporary = temporaryChat(doc);
    if ('pick' in action) {
      const { pick } = action;
      if (state.unavailableHere(pick.model)) tell(tr('官网在这个项目里不提供 {0}', action.label));
      // 临时对话的菜单里根本没有新模型，不能再让用户去菜单里找。
      else if (temporary && !nativeLevels(state).some((row) => sameSelection(row, pick)))
        tell(tr('官网的临时对话不提供 {0}，可以用升降档快捷键换档', action.label));
      else choose(pick, action.label);
      return true;
    }
    const next = steppedLevel(state, action.step, temporary);
    if (next) choose(next, next.label);
    else if ((!temporary && !state.selected.thinkingEffort) || !steps(state, temporary).length)
      tell(tr('当前模型没有可调的档位，请从模型菜单选'));
    else tell(action.step > 0 ? tr('已经是最高档，Pro 请从模型菜单选') : tr('已经是最低档'));
    return true;
  });

  // 用户直接操作官网菜单或滑块，同样表示这段新对话由用户决定档位。
  for (const type of ['pointerdown', 'keydown'])
    doc.addEventListener(
      type,
      (event) => {
        if (event.isTrusted && isNativeModelControl(doc, event.target)) fresh.yield();
      },
      { capture: true, signal },
    );
  watchModelSurface(
    doc,
    signal,
    () => {
      const ready = fresh.apply();
      fresh.keepPureInstant();
      return ready;
    },
    () => fresh.restart(),
  );
}

const models: Feature = {
  id: 'models',
  name: tr('模型快捷键与默认档位'),
  description: tr(
    '新对话默认使用 6.3 Astra Medium 加 Fast，加锁和临时聊天用不了新模型，默认 6.2 Instant。快捷键升降档或直接选档，不会误入 Pro。',
  ),
  fields: modelFields,
  actions: [
    { id: 'models.save-default', label: tr('把当前档位设为新对话默认'), run: saveCurrentAsDefault },
    { id: 'models.site-default', label: tr('新对话使用官网默认档位'), run: useSiteDefault },
  ],
  start,
};
export default models;
