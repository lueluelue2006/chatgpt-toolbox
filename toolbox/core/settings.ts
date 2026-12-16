import type { FeatureContext } from './feature.ts';
import type { SettingStorage } from './gm.ts';
import type { Scope } from './scope.ts';

export type Settings = FeatureContext['settings'];

interface Channel {
  callbacks: Set<(value: unknown) => void>;
  stop(): void;
}

/** 全页共用一个设置对象。同一键只需一个跨页监听，不同功能订阅互不影响。 */
export function createSettings(
  storage: SettingStorage,
  failed: (error: unknown) => void,
): Settings {
  const channels = new Map<string, Channel>();

  function emit(key: string, value: unknown): void {
    for (const callback of [...(channels.get(key)?.callbacks ?? [])]) {
      try {
        callback(value);
      } catch (error) {
        failed(error);
      }
    }
  }

  return {
    get<T>(key: string, fallback: T): T {
      const value = storage.read(key);
      return value === undefined ? fallback : (value as T);
    },
    set<T>(key: string, value: T): void {
      storage.write(key, value);
      // 写成功之后才通知。别的页面的异步回执不会在本标签重复触发。
      emit(key, value);
    },
    watch<T>(key: string, listener: (value: T) => void): () => void {
      let channel = channels.get(key);
      if (!channel) {
        channel = {
          callbacks: new Set(),
          // 多标签页可能连续写同一键。以当前存储为准，旧通知不能让页面倒退。
          stop: storage.observe(key, () => {
            try {
              emit(key, storage.read(key));
            } catch (error) {
              failed(error);
            }
          }),
        };
        channels.set(key, channel);
      }
      const callback = (value: unknown) => listener(value as T);
      channel.callbacks.add(callback);
      return () => {
        if (!channel.callbacks.delete(callback) || channel.callbacks.size) return;
        channels.delete(key);
        channel.stop();
      };
    },
  };
}

/** 功能可自行提前取消 watch；关闭开关也会清掉仍然存活的设置监听。 */
export function scopedSettings(
  settings: Settings,
  scope: Scope,
  failed: (error: unknown) => void,
): Settings {
  return {
    get: settings.get,
    set: settings.set,
    watch<T>(key: string, listener: (value: T) => void): () => void {
      if (scope.signal.aborted) return () => undefined;
      const stop = settings.watch<T>(key, (value) => {
        if (scope.signal.aborted) return;
        try {
          const result: unknown = listener(value);
          if (result && typeof result === 'object' && 'then' in result) {
            void Promise.resolve(result).catch(failed);
          }
        } catch (error) {
          failed(error);
        }
      });
      const forget = scope.own(stop);
      return () => {
        forget();
        stop();
      };
    },
  };
}
