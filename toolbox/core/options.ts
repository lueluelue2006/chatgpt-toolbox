// 配置由功能声明，面板只负责显示与编辑。key 是持久化键，界面改名时应沿用原键。
interface OptionBase {
  readonly key: string;
  readonly label: string;
  readonly description?: string;
}

interface TextOption extends OptionBase {
  readonly kind: 'shortcut' | 'text' | 'multiline';
  readonly defaultValue: string;
  readonly placeholder?: string;
}

interface ChoiceOption extends OptionBase {
  readonly kind: 'choice';
  readonly defaultValue: string;
  readonly options: readonly { value: string; label: string }[];
}

interface NumberOption extends OptionBase {
  readonly kind: 'number';
  readonly defaultValue: number;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
}

interface BooleanOption extends OptionBase {
  readonly kind: 'boolean';
  readonly defaultValue: boolean;
}

export type SettingField = TextOption | ChoiceOption | NumberOption | BooleanOption;
