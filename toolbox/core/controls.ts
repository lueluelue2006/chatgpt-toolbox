import type { LogEntry } from './journal.ts';
import type { SettingField } from './options.ts';
import type { Settings } from './settings.ts';
export type { LogEntry, SettingField, Settings };

export interface PanelFeature {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  state: 'on' | 'off' | 'failed';
}

export interface PanelAction {
  featureId: string;
  id: string;
  label: string;
  enabled: boolean;
}

export type PanelField = SettingField & {
  featureId: string;
  featureName: string;
};

export interface PanelApi {
  version: string;
  features(): readonly PanelFeature[];
  setEnabled(id: string, enable: boolean): void;
  fields(): readonly PanelField[];
  actions(): readonly PanelAction[];
  runAction(featureId: string, id: string): void;
  log(): readonly LogEntry[];
  diagnostics(): readonly LogEntry[];
  subscribe(fn: () => void): () => void;
  settings: Settings;
}
