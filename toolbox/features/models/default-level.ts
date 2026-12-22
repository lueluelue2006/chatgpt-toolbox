import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { temporaryChat } from '../../site/input/controls.ts';
import {
  inUnlockedLockedProject,
  verifiedLockedProjectPath,
} from '../../site/input/locked-new-chat.ts';
import { nativeController } from '../../site/models/controller.ts';
import {
  chooseLevel,
  levelSelected,
  nativeLevels,
  onAutoInstant,
} from '../../site/models/levels.ts';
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

/** 内置默认值：6.3 Astra Medium 加 Fast。官网菜单把 standard 显示为 Medium。 */
const BUILT_IN: DefaultLevel = {
  version: '6.3 Astra',
  model: 'gpt-6.3-astra-wm',
  effort: 'standard',
  tier: 'fast',
  label: 'GPT-6.3 Astra · Medium',
};

/** 加锁聊天和临时聊天里，官网不提供 Astra、Luna 这些新模型。加锁页还会沿用外面选好的新模型，
 * 按钮看着正常，发送键却是灰的。所以这两处一律从 6.2 Instant 开始，与普通新对话的默认值无关。
 * 版本写明 6.2，不用会随官网变动的 Latest。 */
const RESTRICTED: DefaultLevel = {
  version: '6.2',
  model: 'gpt-6-2-instant',
  effort: null,
  tier: null,
  label: 'GPT-6.2 · Instant',
};

/** 官网若执意改回 gpt-6-2，这段时间里最多换这么多次，之后到下一个页面再说，不和它来回抢。 */
const PURE_WINDOW_MS = 10_000;
const PURE_TRIES = 3;

type NewChatPlace = 'ordinary' | 'locked' | 'temporary';

/** 这三处在官网眼里都是新对话，输入框也一样，但能用的模型不同。不在新对话里时返回 null。 */
function newChatPlace(doc: Document): NewChatPlace | null {
  if (!isNewChat(doc)) return null;
  if (temporaryChat(doc)) return 'temporary';
  return verifiedLockedProjectPath(doc) ? 'locked' : 'ordinary';
}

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

/** false 表示用户选择沿用官网默认，加锁和临时聊天也不再干预；未设置过时使用内置默认。 */
function readDefault(ctx: FeatureContext, place: NewChatPlace): DefaultLevel | null {
  const saved = ctx.settings.get<unknown>(KEY, null);
  if (saved === false) return null;
  if (place !== 'ordinary') return RESTRICTED;
  return isDefaultLevel(saved) ? saved : BUILT_IN;
}

const describe = (level: DefaultLevel) => level.label + (level.tier === 'fast' ? ' · Fast' : '');

export function saveCurrentAsDefault(ctx: FeatureContext): void {
  const state = nativeController(ctx.doc);
  const row = state && nativeLevels(state).find((level) => levelSelected(state, level));
  if (!state || !row) {
    ctx.notify(tr('还没读到当前档位，请在有输入框的页面再试'));
    return;
  }
  const level: DefaultLevel = { ...row, tier: state.tier };
  ctx.settings.set(KEY, level);
  ctx.notify(tr('新对话默认使用 {0}', describe(level)));
}

export function useSiteDefault(ctx: FeatureContext): void {
  ctx.settings.set(KEY, false);
  ctx.notify(tr('新对话改用官网默认档位'));
}

/**
 * 每次进入新对话只设置一次默认档位。之后无论用户从菜单还是快捷键改档，都以用户为准。
 * 已有对话保留它自己的档位。
 */
export function newChatDefault(ctx: FeatureContext) {
  const { doc, signal } = ctx;
  let at: NewChatPlace | null = null;
  let done = false;
  let choosing = false;
  let path = '';
  let tries: number[] = [];
  const choose = (level: DefaultLevel, name: string): void => {
    choosing = true;
    void chooseLevel(doc, level, signal, level.tier ?? undefined).then((ok) => {
      choosing = false;
      if (signal.aborted || (!ok && !isNewChat(doc))) return;
      ctx.diagnose(
        name,
        ok,
        ok
          ? tr('官网已确认 {0} · site/models/levels.ts', describe(level))
          : tr('官网没有确认 {0} · site/models/levels.ts', describe(level)),
      );
    });
  };
  return {
    /**
     * 加锁和临时聊天里一直用纯 Instant。官网发完第一条会把它改记成 gpt-6-2，按钮照样写着 Instant，
     * 之后的消息却会自动升到推理档并消耗额度。只纠正这一种情况，用户选的其他档位不动。
     */
    keepPureInstant(): void {
      if (choosing || ctx.settings.get<unknown>(KEY, null) === false) return;
      if (!inUnlockedLockedProject(doc) && !temporaryChat(doc)) return;
      const state = nativeController(doc);
      if (!state || state.blocked || !onAutoInstant(state, RESTRICTED)) return;
      const now = Date.now();
      if (path !== doc.location.pathname) tries = [];
      path = doc.location.pathname;
      tries = tries.filter((time) => now - time < PURE_WINDOW_MS);
      if (tries.length >= PURE_TRIES) return;
      tries.push(now);
      choose(RESTRICTED, tr('保持纯 Instant'));
    },
    /** 用户点了新建对话。首页地址不变时，只有这个手势能说明是另一段新对话。 */
    restart(): void {
      done = false;
    },
    /** 用户已经自己选了档位，这段新对话不再改动。 */
    yield(): void {
      // 页面刚加载、还没检查过时用户就可能按了快捷键，先记下当前页面再标记。
      at = newChatPlace(doc);
      done = true;
    },
    /** 返回 false 表示官网目录还没就绪，需要稍后再试。 */
    apply(): boolean {
      const place = newChatPlace(doc);
      // 从加锁页回到首页、或打开临时聊天时，始终都在“新对话”里，要按位置重新设一次。
      if (place !== at) {
        at = place;
        done = false;
      }
      if (!place || done) return true;
      const wanted = readDefault(ctx, place);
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
      choose(wanted, tr('新对话默认档位'));
      return true;
    },
  };
}
