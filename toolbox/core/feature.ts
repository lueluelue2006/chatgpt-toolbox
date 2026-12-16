import type { SettingField } from './options.ts';

/** 一个浏览器标签内的功能实例。关闭开关或切换脚本时，signal 与所有清理函数一起结束。 */
export interface FeatureContext {
  win: Window & typeof globalThis;
  doc: Document;
  signal: AbortSignal;
  onCleanup(cleanup: () => void): void;
  settings: {
    get<T>(key: string, fallback: T): T;
    set<T>(key: string, value: T): void;
    watch<T>(key: string, listener: (value: T) => void): () => void;
  };
  notify(message: string): void;
  report(area: string, message: string): void;
  /** null 表示当前状态还不能验证，例如用户尚未打开模型菜单。 */
  diagnose(area: string, ok: boolean | null, detail: string): void;
}

export interface FeatureAction {
  id: string;
  label: string;
  menu?: boolean;
  run(ctx: FeatureContext): void | Promise<void>;
}

export interface Feature {
  id: string;
  name: string;
  description?: string;
  defaultEnabled?: boolean;
  fields?: readonly SettingField[];
  actions?: readonly FeatureAction[];
  start(ctx: FeatureContext): void | (() => void);
}
