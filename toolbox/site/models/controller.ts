import { dictationControls } from '../input/controls.ts';
import { activePage, composer, isDots } from '../page.ts';
import { committedProps, firstCommittedProps } from '../react.ts';

type Bag = Record<string, unknown>;
export const VOICE_END =
  'button[aria-label="End Voice"],button[aria-label="结束语音"],button[aria-label="结束语音通话"]';
const MODEL_TRIGGER = 'button[data-composer-navigation-target="reasoning"]';

export function bag(value: unknown): Bag | null {
  return value !== null && typeof value === 'object' ? (value as Bag) : null;
}

export function records(value: unknown): Bag[] {
  return Array.isArray(value) ? value.flatMap((entry) => (bag(entry) ? [entry as Bag] : [])) : [];
}

export function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export function modelTrigger(doc: Document): HTMLButtonElement | null {
  return composer(doc)?.querySelector<HTMLButtonElement>(MODEL_TRIGGER) ?? null;
}

/** 版本和 Power 由同一个原生菜单管理。只认可包含原生 Power 行的弹层，避开其他 Radix 菜单。 */
export function modelMenu(doc: Document): HTMLElement | null {
  const trigger = modelTrigger(doc);
  if (trigger?.getAttribute('aria-expanded') !== 'true') return null;
  const controlled = trigger.getAttribute('aria-controls');
  const linked = controlled ? doc.getElementById(controlled) : null;
  if (linked?.matches('[role="menu"][data-radix-menu-content]')) return linked;
  return (
    Array.from(doc.querySelectorAll<HTMLElement>('[role="menu"][data-radix-menu-content]')).find(
      (menu) =>
        menu.querySelector('[data-reasoning-slider], [role="menuitemradio"][data-model-selected]'),
    ) ?? null
  );
}

export interface Controller {
  /** 官网已提交的选择：slug、versionId、thinkingEffort。 */
  selected: Bag;
  /** 当前账号的模型目录，含 versionOptions 与 serviceTiersByModelSlug。 */
  models: Bag;
  power: Bag | null;
  /** 官网的速度档，例如 standard、fast。它独立于推理强度。 */
  tier: string | null;
  select(value: Bag): void;
  selectTier: ((id: string) => void) | null;
  /** 官网在当前位置禁用了某个模型。加锁和共享项目不提供新模型，目录里却仍标为可用。 */
  unavailableHere(slug: string): boolean;
  blocked: boolean;
}

/** 录音条没有 Power 按钮可供交叉核对。目录中按强度分档的模型，必须读到实际所选
 * 强度才能接受；无需强度的模型则只核对标识。目录尚未就绪时继续等待官网。 */
function dictationSelectionReady(selected: Bag, versions: unknown[]): boolean {
  if (!versions.length) return false;
  if (stringValue(selected.thinkingEffort)) return true;
  return !records(versions).some((version) =>
    records(version.options).some(
      (row) => row.slug === selected.slug && stringValue(row.thinkingEffort),
    ),
  );
}

/** 官网页面只把推理强度写在按钮上，同一强度对应多个模型。即使菜单关闭，按钮的
 * 官网组件也持有已选项和当前账号的可选目录。目录和禁用状态共同决定能否切换。 */
export function nativeController(doc: Document): Controller | null {
  const form = composer(doc);
  if (!form) return null;
  const trigger = form.querySelector<HTMLButtonElement>(MODEL_TRIGGER);
  // 听写用录音条替换模型按钮，录音条的 Send 会在按钮恢复前直接提交。当前表单的
  // 官网组件仍持有实际选择和模型目录，可以核对请求。录音期间官网没有选档入口。
  const source = trigger ?? (dictationControls(form) ? form : null);
  if (!source) return null;
  let power: Bag | null = null;
  let tier: string | null = null;
  let blocked = !trigger || trigger.disabled || trigger.getAttribute('aria-disabled') === 'true';
  for (const props of committedProps(source)) {
    tier ??= stringValue(props.selectedServiceTier);
    if (Array.isArray(props.powerSelections) && props.modelListConfig) {
      power ??= bag(props.selectedPowerSelection);
      blocked ||=
        props.modelSelectionDisabled === true ||
        props.powerSelectionDisabled === true ||
        props.showLockedPowerSlider === true;
    }
    const selected = bag(props.selectedModel);
    const models = bag(props.models);
    const change = props.onModelChange;
    const changeTier = props.onServiceTierChange;
    const disabledReason = props.getModelDisabledReason;
    if (
      selected &&
      stringValue(selected.slug) &&
      models &&
      Array.isArray(models.versionOptions) &&
      typeof change === 'function'
    ) {
      if (!trigger && !dictationSelectionReady(selected, models.versionOptions)) continue;
      return {
        selected,
        models,
        power,
        tier,
        blocked,
        select: (value) => {
          change(value);
        },
        selectTier:
          typeof changeTier === 'function'
            ? (id) => {
                changeTier(id);
              }
            : null,
        unavailableHere: (slug) =>
          typeof disabledReason === 'function' && Boolean(disabledReason(slug)),
      };
    }
  }
  return null;
}

export type ConversationMode = 'chat' | 'live' | 'dots' | 'other';

/** 2026-12-14 起官网不再区分 Chat 和 Work，文字对话一律是 chat，与所选模型无关。
 * 语音通话和 Dots 仍有各自的输入方式，排队、确认等文字功能在那里让位。 */
export function conversationMode(doc: Document): ConversationMode {
  if (isDots(doc)) return 'dots';
  if (/^\/live(?:\/|$)/.test(doc.location.pathname)) return 'live';
  const page = activePage(doc);
  // 通话中的输入框仍有文本模型按钮，以结束通话的按钮为准。
  if (page.querySelector(VOICE_END)) return 'live';
  const form = composer(doc);
  if (!form) return 'other';
  if (!form.querySelector('[data-composer-voice-start]')) {
    const voice = firstCommittedProps(
      form,
      (props) => typeof bag(props.voiceControls)?.isVoiceLayoutActive === 'boolean',
    );
    if (bag(voice?.voiceControls)?.isVoiceLayoutActive === true) return 'live';
  }
  // 录音条会暂时换下模型按钮，表单的官网组件仍持有选择。
  return modelTrigger(doc) || nativeController(doc) ? 'chat' : 'other';
}
