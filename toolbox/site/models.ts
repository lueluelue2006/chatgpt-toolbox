// 模型适配的入口。其他代码只从这里取用，官网改了模型菜单时只需检查 site/models/。
import { conversationMode, nativeController, stringValue, bag } from './models/controller.ts';
import { isProLevel, levelSelected, nativeLevels } from './models/levels.ts';

export { conversationMode, modelMenu, modelTrigger } from './models/controller.ts';
export type { ConversationMode } from './models/controller.ts';

export interface SelectedModel {
  /** 官网请求里的模型标识，如 gpt-6-luna-wm。 */
  readonly model: string;
  /** 官网菜单中的名称，供提示和确认框使用。 */
  readonly label: string;
  readonly effort: string | null;
  readonly pro: boolean;
}

/** 输入框当前选中的模型，以官网已提交的状态为准。读不到时返回 null，调用方不能当作普通模型。 */
export function readSelectedModel(doc: Document): SelectedModel | null {
  const state = nativeController(doc);
  const model = stringValue(state?.selected.slug);
  if (!state || !model) return null;
  const effort = stringValue(state.selected.thinkingEffort);
  const row = nativeLevels(state).find((level) => levelSelected(state, level));
  const title = stringValue(bag(bag(state.models.modelConfigBySlug)?.[model])?.title);
  return {
    model,
    label: row?.label ?? title ?? model,
    effort,
    pro: isProLevel(model, effort),
  };
}

/** 文字对话：排队、Pro 确认、正文字体等功能都只在这里生效。 */
export function inTextChat(doc: Document): boolean {
  return conversationMode(doc) === 'chat';
}
