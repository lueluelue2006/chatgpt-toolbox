import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';
import { clearRetiredData, lastTouched } from './retired.ts';

const DAY = 24 * 60 * 60 * 1000;

/** 只模拟清理会用到的几个接口：列库、读全部记录、删库。 */
function databases(content: Record<string, Record<string, unknown[]>>) {
  const answer = <T>(result: T) => {
    const request = { result, onsuccess: null as null | (() => void), onerror: null };
    queueMicrotask(() => request.onsuccess?.());
    return request;
  };
  return {
    databases: () => Promise.resolve(Object.keys(content).map((name) => ({ name }))),
    open: (name: string) =>
      answer({
        objectStoreNames: Object.keys(content[name]!),
        transaction: () => ({
          objectStore: (table: string) => ({ getAll: () => answer(content[name]![table]) }),
        }),
        close() {},
      }),
    deleteDatabase(name: string) {
      delete content[name];
      return answer(undefined);
    },
  };
}

async function clear(content: Record<string, Record<string, unknown[]>>, keys: string[] = []) {
  const win = new Window({ url: 'https://chatgpt.com/' });
  for (const key of keys) win.localStorage.setItem(key, '1');
  Object.assign(win, {
    indexedDB: databases(content),
    requestIdleCallback: (run: () => void) => run(),
  });
  clearRetiredData(win as unknown as globalThis.Window, (error) => assert.fail(String(error)));
  await new Promise((resolve) => setTimeout(resolve, 10));
  const left = Object.keys(win.localStorage);
  await win.happyDOM.close();
  return { databases: Object.keys(content), keys: left };
}

test('清掉用量历史和 4.2 的旧记录，图钉库、设置和官网自己的数据都不动', async () => {
  const pins = 'cgt-toolbox-navigation-v1-user';
  const kept = [
    'chatgpt-toolbox:settings:model.preset',
    'chatgpt-toolbox:observed-send-keys:v2:a',
    'oai/x',
  ];
  const left = await clear(
    {
      'gptweb-usage-ledger-v1': {},
      'cge-model-usage-v1': {},
      [pins]: {},
      'codex-data-keys-v1': {},
    },
    [
      'chatgpt-toolbox:settings:usage:backup:v1:a',
      'chatgpt-toolbox:chat-startup:v1',
      'chatgpt-toolbox:observed-send-keys:v1',
      'chatgpt-toolbox:storage-binding:v1:a',
      ...kept,
    ],
  );
  assert.deepEqual(left, { databases: [pins, 'codex-data-keys-v1'], keys: kept });
});

test('3.9 的旧图钉库等最新一条也满 30 天才删', async () => {
  const library = (age: number) => ({
    'cge-data': {
      marks: [{ createdAt: Date.now() - 60 * DAY }],
      trash: [{ deletedAt: Date.now() - age }],
      meta: [{ updatedAt: Date.now() }],
    },
  });
  assert.deepEqual((await clear(library(29 * DAY))).databases, ['cge-data']);
  assert.deepEqual((await clear(library(31 * DAY))).databases, []);
  assert.equal(lastTouched([null, 'x', { createdAt: '1' }, { updatedAt: 5, deletedAt: 9 }]), 9);
});
