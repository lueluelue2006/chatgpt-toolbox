import { nativeController, records, stringValue, bag, type Controller } from './controller.ts';

/** 官网目录中的一档。version 和 effort 保留官网原值，不能用显示名称代替。 */
export interface ModelLevel {
  version: string;
  model: string;
  effort: string | null;
  label: string;
}

export type ModelSelection = Pick<ModelLevel, 'version' | 'model' | 'effort'>;

/** 合并后 Pro 是每个模型最高的强度档 ultra；旧的 Pro 则是单独的模型名，例如 gpt-6-pro。 */
export function isProLevel(model: string | null, effort: string | null): boolean {
  return effort === 'ultra' || (!!model && /(?:^|[-_.])pro(?:$|[-_.])/i.test(model));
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
    state.select({
      slug: wanted.model,
      versionId: wanted.version,
      ...(wanted.effort ? { thinkingEffort: wanted.effort } : {}),
    });
    if (!(await settled(doc, signal, (next) => levelSelected(next, wanted)))) return false;
  }
  if (!tier) return true;
  // 速度档按模型保存，必须在模型提交之后再设，否则会写到上一个模型名下。
  const current = nativeController(doc);
  if (!current || !offersTier(current, wanted.model, tier)) return true;
  if (current.tier === tier) return true;
  current.selectTier?.(tier);
  return settled(doc, signal, (next) => next.tier === tier);
}
