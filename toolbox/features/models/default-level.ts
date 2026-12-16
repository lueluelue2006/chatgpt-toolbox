import type { FeatureContext } from '../../core/feature.ts';
import { nativeController } from '../../site/models/controller.ts';
import { chooseLevel, levelSelected, nativeLevels } from '../../site/models/levels.ts';
import { isNewChat } from '../../site/page.ts';

const KEY = 'model.default';

/** 新对话使用的档位。tier 是官网的速度档，与推理强度分开保存。 */
interface DefaultLevel {
  version: string;
  model: string;
  effort: string | null;
  tier: string | null;
  label: string;
}

/** 用户指定的默认值：6.3 Astra 最低强度加 Fast。官网菜单把最低强度 min 显示为 Light。 */
const BUILT_IN: DefaultLevel = {
  version: '6.3 Astra',
  model: 'gpt-6.3-astra-wm',
  effort: 'min',
  tier: 'fast',
  label: 'GPT-6.3 Astra · Light',
};

function isDefaultLevel(value: unknown): value is DefaultLevel {
  if (!value || typeof value !== 'object') return false;
  const level = value as Record<string, unknown>;
  return (
    typeof level.version === 'string' &&
    typeof level.model === 'string' &&
    (level.effort === null || typeof level.effort === 'string') &&
    (level.tier === null || typeof level.tier === 'string') &&
    typeof level.label === 'string'
  );
}

/** false 表示用户选择沿用官网默认；未设置过时使用内置默认。 */
function readDefault(ctx: FeatureContext): DefaultLevel | null {
  const saved = ctx.settings.get<unknown>(KEY, null);
  if (saved === false) return null;
  return isDefaultLevel(saved) ? saved : BUILT_IN;
}

const describe = (level: DefaultLevel) => level.label + (level.tier === 'fast' ? ' · Fast' : '');

export function saveCurrentAsDefault(ctx: FeatureContext): void {
  const state = nativeController(ctx.doc);
  const row = state && nativeLevels(state).find((level) => levelSelected(state, level));
  if (!state || !row) {
    ctx.notify('还没读到当前档位，请在有输入框的页面再试');
    return;
  }
  const level: DefaultLevel = { ...row, tier: state.tier };
  ctx.settings.set(KEY, level);
  ctx.notify('新对话默认使用 ' + describe(level));
}

export function useSiteDefault(ctx: FeatureContext): void {
  ctx.settings.set(KEY, false);
  ctx.notify('新对话改用官网默认档位');
}

/**
 * 每次进入新对话只设置一次默认档位。之后无论用户从菜单还是快捷键改档，都以用户为准。
 * 已有对话保留它自己的档位。
 */
export function newChatDefault(ctx: FeatureContext) {
  const { doc, signal } = ctx;
  let atHome = false;
  let done = false;
  return {
    /** 用户点了新建对话。首页地址不变时，只有这个手势能说明是另一段新对话。 */
    restart(): void {
      done = false;
    },
    /** 用户已经自己选了档位，这段新对话不再改动。 */
    yield(): void {
      // 页面刚加载、还没检查过时用户就可能按了快捷键，先记下当前页面再标记。
      atHome = isNewChat(doc);
      done = true;
    },
    /** 返回 false 表示官网目录还没就绪，需要稍后再试。 */
    apply(): boolean {
      const home = isNewChat(doc);
      if (home !== atHome) {
        atHome = home;
        done = false;
      }
      if (!home || done) return true;
      const wanted = readDefault(ctx);
      if (!wanted) {
        done = true;
        return true;
      }
      const state = nativeController(doc);
      const ready =
        state &&
        !state.blocked &&
        nativeLevels(state).some(
          (row) =>
            row.version === wanted.version &&
            row.model === wanted.model &&
            row.effort === wanted.effort,
        );
      if (!ready) return false;
      done = true;
      void chooseLevel(doc, wanted, signal, wanted.tier ?? undefined).then((ok) => {
        if (signal.aborted || (!ok && !isNewChat(doc))) return;
        ctx.diagnose(
          '新对话默认档位',
          ok,
          (ok ? '官网已确认 ' : '官网没有确认 ') + describe(wanted) + ' · site/models/levels.ts',
        );
      });
      return true;
    },
  };
}
