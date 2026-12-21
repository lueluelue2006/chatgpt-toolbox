import assert from 'node:assert/strict';
import test from 'node:test';
import type { NavMessage } from '../../site/navigation.ts';
import { Catalog } from './catalog.ts';
import type { Destination } from './records.ts';
import { seeker } from './seek.ts';

const HEIGHT = 400;
const SCREEN = 600;

/** 40 条消息的虚拟列表，只挂载屏幕附近的几条。 */
function timeline() {
  const keys = Array.from({ length: 40 }, (_, i) => 'm' + i);
  const catalog = new Catalog(undefined as unknown as Document);
  const host = {
    scrollTop: 0,
    scrollHeight: keys.length * HEIGHT,
    clientHeight: SCREEN,
    clientTop: 0,
    clientLeft: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: SCREEN, left: 0, right: 800 }),
    ownerDocument: { defaultView: { innerHeight: SCREEN } },
  } as unknown as HTMLElement;
  const at = (index: number) => index * HEIGHT - host.scrollTop;
  function mount() {
    catalog.order = keys;
    catalog.mounted = keys.flatMap((key, i) =>
      at(i) < SCREEN + HEIGHT && at(i) > -2 * HEIGHT
        ? [
            {
              key,
              aliases: [key],
              role: 'user',
              turnId: key,
              label: key,
              element: {
                getBoundingClientRect: () => ({ top: at(i), bottom: at(i) + HEIGHT }),
              },
            } as unknown as NavMessage,
          ]
        : [],
    );
  }
  mount();
  return { catalog, host, mount };
}

const target = (messageId: string, below?: number): Destination => ({
  conversation: 'c',
  title: '',
  messageId,
  turnId: messageId,
  role: 'user',
  label: '',
  below,
});

test('记录的距离差得很远时，按目录顺序也能在几步内找到', () => {
  for (const index of [0, 3, 21, 39]) {
    const { catalog, host, mount } = timeline();
    const key = 'm' + index;
    // 距离按补入早期内容之前的旧布局记录，差了半个对话。
    catalog.items.set(key, { key, aliases: [], role: 'user', turnId: key, label: '', below: 8000 });
    const next = seeker(catalog, target(key));
    let steps = 0;
    while (!catalog.mounted.some((item) => item.key === key)) {
      const top = next(host);
      assert.equal(typeof top, 'number');
      host.scrollTop = Math.min(host.scrollHeight - SCREEN, Math.max(0, top as number));
      mount();
      assert.ok(++steps < 10, key + ' 用了太多步');
    }
  }
});

test('列表还没换上新位置的消息时先等，目录里没有的消息交给上层往上找', () => {
  const { catalog, host } = timeline();
  catalog.items.set('m30', {
    key: 'm30',
    aliases: [],
    role: 'user',
    turnId: 'm30',
    label: '',
    below: 4000,
  });
  const next = seeker(catalog, target('m30'));
  host.scrollTop = next(host) as number;
  assert.equal(next(host), null);
  const missing = seeker(catalog, target('elsewhere'));
  const answers = Array.from({ length: 13 }, () => missing(host));
  assert.deepEqual([answers[0], answers[12]], [null, 'unknown']);
});
