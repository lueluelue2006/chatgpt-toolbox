import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { Feature, FeatureContext } from './feature.ts';
import { createHost } from './host.ts';
import { createJournal } from './journal.ts';
import { createScope } from './scope.ts';
import { createSettings } from './settings.ts';
import type { SettingStorage } from './gm.ts';

function sharedStorage() {
  // 两个独立标签共享值；本页写入只有本页同步通知，其余页面收到跨页通知。
  const values = new Map<string, unknown>();
  const watches = new Map<string, Set<{ tab: symbol; fn(): void }>>();
  function tab(): SettingStorage {
    const self = Symbol();
    return {
      read: (key) => values.get(key),
      write(key, value) {
        values.set(key, value);
        for (const sub of watches.get(key) ?? []) if (sub.tab !== self) sub.fn();
      },
      observe(key, fn) {
        const entry = { tab: self, fn };
        const group = watches.get(key) ?? new Set<typeof entry>();
        watches.set(key, group);
        group.add(entry);
        return () => {
          group.delete(entry);
        };
      },
    };
  }
  return { tab };
}

function start(features: Feature[], storage: SettingStorage) {
  const dom = new TestWindow();
  const win = dom as unknown as Window & typeof globalThis;
  const journal = createJournal(() => undefined);
  const fail = (error: unknown) => {
    throw error;
  };
  const scope = createScope(() => new win.AbortController(), fail);
  const settings = createSettings(storage, fail);
  const notices: string[] = [];
  const host = createHost(features, {
    win,
    settings,
    journal,
    root: scope,
    changed: () => undefined,
    announce: (text) => notices.push(text),
  });
  host.start();
  return { win, scope, host, settings, journal, notices };
}

test('远端开关同步、关闭后不再响应、重新开启只运行一个实例', () => {
  const storage = sharedStorage();
  let calls = 0;
  let cleaned = 0;
  const probe: Feature = {
    id: 'probe',
    name: '探针',
    start(ctx) {
      ctx.win.addEventListener(
        'resize',
        () => {
          calls++;
        },
        { signal: ctx.signal },
      );
      ctx.settings.watch('probe.value', () => {
        calls++;
      });
      return () => {
        cleaned++;
      };
    },
  };
  const first = start([probe], storage.tab());
  const second = start([probe], storage.tab());
  first.win.dispatchEvent(new first.win.Event('resize'));
  assert.equal(calls, 1);
  first.host.setEnabled('probe', false);
  assert.deepEqual(
    second.host.features().map((x) => x.state),
    ['off'],
  );
  second.win.dispatchEvent(new second.win.Event('resize'));
  first.settings.set('probe.value', 1);
  assert.equal(calls, 1);
  assert.equal(cleaned, 2);
  second.host.setEnabled('probe', true);
  first.host.setEnabled('probe', true);
  first.settings.set('probe.value', 2);
  assert.equal(calls, 3);
  first.scope.end();
  second.scope.end();
  assert.equal(cleaned, 4);
});

test('一个功能半途启动失败，已注册资源会释放，其他功能仍可操作', async () => {
  const trace: string[] = [];
  const a: Feature = {
    id: 'broken',
    name: '例一',
    start(ctx) {
      ctx.onCleanup(() => {
        trace.push('早');
      });
      ctx.onCleanup(() => {
        trace.push('晚');
        throw new Error('清理异常');
      });
      throw new Error('启动异常');
    },
  };
  const b: Feature = {
    id: 'viewer',
    name: '例二',
    start() {},
    actions: [
      {
        id: 'open',
        label: '打开',
        run: async () => {
          throw new Error('未打开');
        },
      },
    ],
  };
  const { host, scope, journal, notices } = start([a, b], sharedStorage().tab());
  assert.deepEqual(
    host.features().map((x) => x.state),
    ['failed', 'on'],
  );
  assert.deepEqual(trace, ['晚', '早']);
  host.runAction('viewer', 'open');
  await Promise.resolve();
  assert.deepEqual(
    journal.log().map((entry) => entry.message),
    ['未打开', '启动异常', '清理异常'],
  );
  assert.match(notices[0] ?? '', /打开/);
  host.setEnabled('viewer', false);
  assert.equal(host.actions()[0]?.enabled, false);
  scope.end();
});

test('关闭后到达的异步观察不会覆盖重新开启页面的诊断', () => {
  const contexts: FeatureContext[] = [];
  const a: Feature = {
    id: 'a',
    name: '甲',
    start(ctx) {
      contexts.push(ctx);
    },
  };
  const { host, scope, journal } = start([a], sharedStorage().tab());
  const old = contexts[0]!;
  old.diagnose('站点', null, '尚未观测');
  host.setEnabled('a', false);
  host.setEnabled('a', true);
  contexts[1]!.diagnose('站点', true, '已核实');
  old.diagnose('站点', false, '迟到的失败');
  assert.deepEqual(
    journal.diagnostics().map((x) => x.ok),
    [true],
  );
  scope.end();
});
