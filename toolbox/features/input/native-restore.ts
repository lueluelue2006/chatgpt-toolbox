import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { normalizeShortcuts } from '../../core/shortcuts.ts';
import { keyboardRow, rowBindings, verifiedKeyboardScope } from '../../site/input/keymap.ts';
import {
  planNativeKeys,
  wholeKeyboardPage,
  writeNativeRow,
  type KeyChange,
} from '../../site/input/native-preset.ts';

/**
 * original 是这个账号应用预设前的原始组合。单步开始前，possible 同时容纳点击前和点击后
 * 的可预见回显。即使页面刚清除组合就被刷新，下一次仍可辨认这次写入并恢复原组合。
 */
interface RecoveryRow {
  id: string;
  original: string;
  possible: string[];
}

function validSpec(value: unknown): value is string {
  return typeof value === 'string' && normalizeShortcuts(value) === value;
}

function validRow(value: unknown): value is RecoveryRow {
  if (!value || typeof value !== 'object') return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    /^[\w.-]+$/.test(value.id) &&
    'original' in value &&
    validSpec(value.original) &&
    'possible' in value &&
    Array.isArray(value.possible) &&
    value.possible.length > 0 &&
    value.possible.every(validSpec)
  );
}

function historyFor(ctx: FeatureContext, key: string): Map<string, RecoveryRow> {
  const stored = ctx.settings.get<unknown>(key, []);
  if (
    !Array.isArray(stored) ||
    !stored.every(validRow) ||
    new Set(stored.map((row) => row.id)).size !== stored.length
  )
    throw new Error(tr('保存的撤销清单无法核对，已保留供恢复'));
  return new Map(stored.map((row) => [row.id, { ...row, possible: [...row.possible] }]));
}

function binding(doc: Document, id: string): string | null {
  const row = keyboardRow(doc, id);
  return row ? rowBindings(row) : null;
}

function undoPlan(
  doc: Document,
  history: Map<string, RecoveryRow>,
): { changes: KeyChange[]; skipped: number } {
  const changes: KeyChange[] = [];
  let skipped = 0;
  for (const row of history.values()) {
    const actual = binding(doc, row.id);
    if (actual === row.original) continue;
    // 上次写入后用户在其他位置改了组合，撤销时保留用户的新选择。
    if (actual === null || !row.possible.includes(actual)) {
      skipped++;
      continue;
    }
    changes.push({ id: row.id, before: actual, after: row.original });
  }
  return { changes, skipped };
}

function captureOriginals(history: Map<string, RecoveryRow>, changes: KeyChange[]): void {
  for (const change of changes) {
    const saved = history.get(change.id);
    if (!saved || !saved.possible.includes(change.before)) {
      history.set(change.id, { id: change.id, original: change.before, possible: [change.before] });
    }
  }
}

/** 官网会拒绝已被其他行占用的组合。先释放所有需要更改的原绑定，再设置目标，两项互换也可恢复。 */
function inWriteOrder(changes: KeyChange[]): KeyChange[] {
  return [
    ...changes
      .filter((row) => row.before)
      .map((row) => ({ id: row.id, before: row.before, after: '' })),
    ...changes
      .filter((row) => row.after)
      .map((row) => ({ id: row.id, before: '', after: row.after })),
  ];
}

type ScopeReader = (doc: Document) => string | null;

async function perform(
  ctx: FeatureContext,
  scopeFor: ScopeReader,
  scope: string,
  undo: boolean,
): Promise<void> {
  const { win, doc } = ctx;
  const active = () => !ctx.signal.aborted && scopeFor(doc) === scope && wholeKeyboardPage(doc);
  if (!active()) {
    ctx.notify(tr('请清空官网快捷键搜索并结束录制，待完整设置列表出现后再试'));
    return;
  }
  const key = 'input.native-keys.undo.v2:' + encodeURIComponent(scope);
  const history = historyFor(ctx, key);
  const plan = undo
    ? undoPlan(doc, history)
    : planNativeKeys(doc, /^Mac/i.test(win.navigator.platform));
  if (!plan) {
    ctx.notify(tr('官网尚未显示可核对的完整快捷键列表'));
    return;
  }
  const skip = plan.skipped ? tr('，另有 {0} 项无法安全核对', plan.skipped) : '';
  if (!plan.changes.length) {
    ctx.notify(
      undo ? tr('当前没有可撤销的官网绑定{0}', skip) : tr('官网可编辑的绑定已经符合预设{0}', skip),
    );
    return;
  }
  const description = undo
    ? tr('恢复此次预设前保存的组合')
    : tr('启用聚焦输入框、新建对话、普通发送，并停用其余可编辑组合');
  if (!win.confirm(tr('{0}。本次修改 {1} 项{2}。继续吗？', description, plan.changes.length, skip)))
    return;
  if (!active()) throw new Error(tr('当前账号、搜索条件或功能状态已变化'));
  for (const row of plan.changes)
    if (binding(doc, row.id) !== row.before)
      throw new Error(tr('确认期间官网绑定发生变化，请重新核对'));
  captureOriginals(history, plan.changes);
  const save = () =>
    ctx.settings.set(
      key,
      [...history.values()].map((row) => ({ ...row, possible: [...row.possible] })),
    );
  save();

  for (const step of inWriteOrder(plan.changes)) {
    const row = history.get(step.id)!;
    await writeNativeRow(doc, step, ctx.signal, {
      active,
      checkpoint(states) {
        row.possible = [...new Set(states)];
        save();
      },
    });
  }
  if (undo) {
    for (const row of plan.changes) {
      const prior = history.get(row.id);
      if (prior && binding(doc, row.id) === prior.original) history.delete(row.id);
    }
    save();
  }
  ctx.notify(tr('已更新 {0} 项官网快捷键{1}', plan.changes.length, skip));
}

/** 同账号跨标签页互斥；旧数据、行位置和按键组合始终经本账号的官网设置页复核。 */
export function createNativeRestore(
  ctx: FeatureContext,
  scopeFor: ScopeReader = verifiedKeyboardScope,
): (undo: boolean) => Promise<void> {
  const { win, doc } = ctx;
  let running = false;

  return async (undo) => {
    if (running || ctx.signal.aborted) return;
    const scope = scopeFor(doc);
    if (!scope) {
      ctx.notify(tr('当前账号身份尚未核实，暂缓修改官网快捷键'));
      return;
    }
    running = true;
    try {
      const locks = win.navigator.locks;
      if (locks?.request) {
        await locks.request(
          'chatgpt-toolbox:native-keyboard:' + scope,
          { ifAvailable: true },
          async (lock) => {
            if (lock) await perform(ctx, scopeFor, scope, undo);
            else ctx.notify(tr('另一个标签页正在修改同账号快捷键'));
          },
        );
      } else {
        await perform(ctx, scopeFor, scope, undo);
      }
    } catch (error) {
      ctx.report(tr('官网快捷键'), error instanceof Error ? error.message : tr('官网录制失败'));
      ctx.notify(tr('官网快捷键更改已中止。回到原账号的完整快捷键页可以撤销已更改的组合'));
    } finally {
      running = false;
    }
  };
}
