import { tr } from '../../core/i18n.ts';
import type { SettingField } from '../../core/options.ts';

export interface PromptAction {
  id: 'zh' | 'de' | 'en' | 'explain';
  label: string;
  text: string;
  shortcut: string;
}

const mac = typeof navigator !== 'undefined' && /^Mac/.test(navigator.platform);
export const prompts: readonly PromptAction[] = [
  { id: 'zh', label: tr('翻译成中文'), text: tr('翻译成中文'), shortcut: mac ? 'Ctrl+KeyZ' : '' },
  { id: 'de', label: tr('翻译成德语'), text: tr('翻译成德语'), shortcut: mac ? 'Ctrl+KeyD' : '' },
  { id: 'en', label: tr('翻译成英文'), text: tr('翻译成英文'), shortcut: mac ? 'Ctrl+KeyE' : '' },
  { id: 'explain', label: tr('啥意思'), text: tr('啥意思'), shortcut: mac ? 'Ctrl+KeyS' : '' },
];

/** Dot 像即时消息，回车直接发送，⌘Enter 也能发，⇧Enter 换行。普通对话仍是回车换行。 */
export const dotsDefault = 'Enter,NumpadEnter,' + (mac ? 'Meta+Enter' : 'Ctrl+Enter');
export const dotsKey = 'input.shortcut.dots';
export const promptKey = (id: PromptAction['id']): string => `input.prompt.${id}`;
export const shortcutKey = (id: PromptAction['id']): string => `input.shortcut.${id}`;

export const inputFields: readonly SettingField[] = [
  ...prompts.flatMap((action): SettingField[] => [
    {
      kind: 'shortcut',
      key: shortcutKey(action.id),
      label: tr('{0}并发送', action.label),
      defaultValue: action.shortcut,
    },
    {
      kind: 'multiline',
      key: promptKey(action.id),
      label: tr('{0}的 Prompt', action.label),
      defaultValue: action.text,
      description: tr('原样加在草稿开头，可以包含换行和代码。'),
    },
  ]),
  { kind: 'shortcut', key: dotsKey, label: tr('Dots 发送'), defaultValue: dotsDefault },
];
