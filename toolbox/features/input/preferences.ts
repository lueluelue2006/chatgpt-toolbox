import type { SettingField } from '../../core/options.ts';

export interface PromptAction {
  id: 'zh' | 'de' | 'en' | 'explain';
  label: string;
  text: string;
  shortcut: string;
}

const mac = typeof navigator !== 'undefined' && /^Mac/.test(navigator.platform);
export const prompts: readonly PromptAction[] = [
  { id: 'zh', label: '翻译成中文', text: '翻译成中文', shortcut: mac ? 'Ctrl+KeyZ' : '' },
  { id: 'de', label: '翻译成德语', text: '翻译成德语', shortcut: mac ? 'Ctrl+KeyD' : '' },
  { id: 'en', label: '翻译成英文', text: '翻译成英文', shortcut: mac ? 'Ctrl+KeyE' : '' },
  { id: 'explain', label: '啥意思', text: '啥意思', shortcut: mac ? 'Ctrl+KeyS' : '' },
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
      label: `${action.label}并发送`,
      defaultValue: action.shortcut,
    },
    {
      kind: 'multiline',
      key: promptKey(action.id),
      label: `${action.label}的 Prompt`,
      defaultValue: action.text,
      description: '原样加在草稿开头，可以包含换行和代码。',
    },
  ]),
  { kind: 'shortcut', key: dotsKey, label: 'Dots 发送', defaultValue: dotsDefault },
];
