import { nativeController, records, stringValue, bag, type Controller } from './controller.ts';

/** 官网目录中的一档。version 和 effort 保留官网原值，不能用显示名称代替。 */
export interface ModelLevel {
  version: string;
  model: string;
  effort: string | null;
  label: string;
  /** 分开显示时用的模型名和档位名，例如 GPT-6.2 和 Medium。 */
  family: string;
  title: string | null;
}

export type ModelSelection = Pick<ModelLevel, 'version' | 'model' | 'effort'>;

/** Pro 通常是每个模型最高的强度档 ultra，也有单独的模型名，例如 gpt-6-pro。 */
export function isProLevel(model: string | null, effort: string | null): boolean {
  return effort === 'ultra' || (!!model && /(?:^|[-_.])pro(?:$|[-_.])/i.test(model));
}

const RANK_BY_TITLE: Readonly<Record<string, number>> = {
  instant: 1,
  light: 1,
  medium: 2,
  high: 3,
  'extra high': 4,
  max: 5,
  pro: 6,
};
const RANK_BY_EFFORT: Readonly<Record<string, number>> = {
  min: 1,
  standard: 2,
  extended: 3,
  xhigh: 4,
  max: 5,
  ultra: 6,
};

/**
 * 档位的等级，1 最低、6 是 Pro，用来决定颜色。先看官网写的档位名，因为临时对话的旧目录里
 * Extra High 的强度值是 max，只看强度会和真正的 Max 同色。界面是别的语言时再看强度。
 */
export function levelRank(level: Pick<ModelLevel, 'model' | 'effort' | 'title'>): number {
  if (isProLevel(level.model, level.effort)) return 6;
  return (
    RANK_BY_TITLE[level.title?.trim().toLowerCase() ?? ''] ??
    RANK_BY_EFFORT[level.effort ?? ''] ??
    1
  );
}

/** 只列出官网对当前账号、在当前位置开放的档位，顺序与官网菜单一致。 */
export function nativeLevels(state: Controller): ModelLevel[] {
  const levels: ModelLevel[] = [];
  for (const group of records(state.models.versionOptions)) {
    const version = stringValue(group.id);
    if (!version || group.disabled === true || group.isLocked === true) continue;
    for (const option of records(group.options)) {
      const model = stringValue(option.slug);
      if (
        !model ||
        option.isAvailable !== true ||
        option.isLocked === true ||
        option.disabled === true ||
        state.unavailableHere(model)
      )
        continue;
      const family = stringValue(group.label) ?? version;
      const title = stringValue(option.title);
      levels.push({
        version,
        model,
        effort: stringValue(option.thinkingEffort),
        label: title ? family + ' · ' + title : family,
        // 默认范围那一组里混着几种模型，组名只写 Default，所以优先用每一项自己的模型名。
        family: stringValue(option.modelTitle) ?? family,
        title,
      });
    }
  }
  return levels;
}

export function levelSelected(state: Controller, row: ModelSelection): boolean {
  return (
    row.model === state.selected.slug &&
    row.version === state.selected.versionId &&
    row.effort === stringValue(state.selected.thinkingEffort)
  );
}

/** 当前档位在目录里的那一项。官网有时把版本记成目录里没有的 range，此时按模型和强度找。 */
export function currentLevel(state: Controller): ModelLevel | null {
  const levels = nativeLevels(state);
  return (
    levels.find((row) => levelSelected(state, row)) ??
    levels.find(
      (row) =>
        row.model === state.selected.slug &&
        row.effort === stringValue(state.selected.thinkingEffort),
    ) ??
    null
  );
}

/** 当前停在“自动决定要不要推理”的那种 Instant，例如 gpt-6-2，而目录里另有纯 Instant 可选。 */
export function onAutoInstant(state: Controller, pure: ModelSelection): boolean {
  return (
    !levelSelected(state, pure) &&
    settledOn(state, pure) &&
    nativeLevels(state).some((row) => sameSelection(row, pure))
  );
}

/** 普通对话里选 6.2 的 Instant，官网会改记成默认范围里的 gpt-6-2，菜单上仍写“6.2 Sol Instant”。
 * 确认切换结果时两种写法都算数，否则会误报没有切换成功。两者并不等价：gpt-6-2 会自动决定
 * 要不要推理，gpt-6-2-instant 从不推理。所以这里只用来确认结果，不能用来判断“已经选好”。 */
function settledOn(state: Controller, wanted: ModelSelection): boolean {
  if (levelSelected(state, wanted)) return true;
  const { slug, thinkingEffort } = state.selected;
  return (
    wanted.effort === null &&
    !stringValue(thinkingEffort) &&
    wanted.model === String(slug) + '-instant'
  );
}

export function sameSelection(a: ModelSelection, b: ModelSelection): boolean {
  return a.version === b.version && a.model === b.model && a.effort === b.effort;
}

/**
 * 当前版本里可以用快捷键升降的档位。Pro 消耗大，只能由用户从官网菜单选。
 * Instant 没有强度，平时不参与，免得降档时悄悄换了模型。临时对话里官网只给旧目录，
 * 默认就停在 Instant，不算进来的话快捷键一档也动不了，所以在那里把它当最低档。
 */
export function steps(state: Controller, withInstant = false): ModelLevel[] {
  return nativeLevels(state).filter(
    (row) =>
      row.version === state.selected.versionId &&
      (withInstant || row.effort !== null) &&
      !isProLevel(row.model, row.effort),
  );
}

export function steppedLevel(
  state: Controller,
  direction: 1 | -1,
  withInstant = false,
): ModelLevel | null {
  const levels = steps(state, withInstant);
  const index = levels.findIndex((row) => levelSelected(state, row));
  // 当前是 Pro 时，降档回到最高的普通档。不参与升降的 Instant 也会走到这里，保持不动。
  if (index < 0)
    return direction < 0 &&
      isProLevel(stringValue(state.selected.slug), stringValue(state.selected.thinkingEffort))
      ? (levels.at(-1) ?? null)
      : null;
  return levels[index + direction] ?? null;
}

/** 所选模型是否提供这个速度档。没有的模型保持官网默认。 */
export function offersTier(state: Controller, model: string, tier: string): boolean {
  const tiers = bag(state.models.serviceTiersByModelSlug)?.[model];
  return records(tiers).some((row) => row.id === tier);
}

/** 等官网真正提交选择后才算成功。选择回调返回时，官网组件通常还没有更新。 */
async function settled(
  doc: Document,
  signal: AbortSignal,
  check: (state: Controller) => boolean,
): Promise<boolean> {
  const win = doc.defaultView;
  const until = Date.now() + 1500;
  while (win && !signal.aborted && Date.now() < until) {
    const state = nativeController(doc);
    if (state && check(state)) return true;
    await new Promise<void>((resolve) => win.setTimeout(resolve, 24));
  }
  return false;
}

/** 选择官网目录里的一档，可同时指定速度档。目录里没有这一档时返回 false，不猜测替代项。 */
export async function chooseLevel(
  doc: Document,
  wanted: ModelSelection,
  signal: AbortSignal,
  tier?: string,
): Promise<boolean> {
  const state = nativeController(doc);
  if (!state || state.blocked || signal.aborted) return false;
  if (!nativeLevels(state).some((row) => sameSelection(row, wanted))) return false;
  if (!levelSelected(state, wanted)) {
    const before = state.selected.slug;
    // Instant 没有强度，也要明确传 null。省略这个字段时服务器返回 422，官网随即退回原来的模型。
    state.select({
      slug: wanted.model,
      versionId: wanted.version,
      thinkingEffort: wanted.effort,
    });
    // 原来就停在 gpt-6-2 时，它可能是还没更新的旧状态，要多等一会儿看官网会不会换成纯 Instant。
    const changed = await settled(
      doc,
      signal,
      (next) =>
        levelSelected(next, wanted) || (next.selected.slug !== before && settledOn(next, wanted)),
    );
    if (!changed) {
      const now = nativeController(doc);
      if (signal.aborted || !now || !settledOn(now, wanted)) return false;
    }
  }
  if (!tier) return true;
  // 速度档按模型保存，必须在模型提交之后再设，否则会写到上一个模型名下。
  const current = nativeController(doc);
  if (!current || !offersTier(current, wanted.model, tier)) return true;
  if (current.tier === tier) return true;
  current.selectTier?.(tier);
  return settled(doc, signal, (next) => next.tier === tier);
}
