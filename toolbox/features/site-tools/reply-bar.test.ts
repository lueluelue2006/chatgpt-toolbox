import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import { replySentAt } from '../../site/tools/reply-bar.ts';
import { replyTimeLabel } from './reply-bar.ts';

test('时间写法与官网菜单一致，今天和昨天按日历日区分', () => {
  const at = (day: number, hour: number, minute: number) =>
    new Date(2026, 11, day, hour, minute).getTime();
  const now = at(15, 0, 20);
  const label = (time: number, lang = 'en-US') =>
    replyTimeLabel(time, now, lang).replace(/\s/gu, ' ');
  assert.equal(label(at(15, 0, 7)), 'Today, 12:07 AM');
  assert.equal(label(at(14, 23, 31)), 'Yesterday, 11:31 PM');
  assert.equal(label(at(3, 17, 5)), 'Dec 3, 5:05 PM');
  assert.equal(label(new Date(2025, 5, 2, 9, 0).getTime()), 'Jun 2, 2025, 9:00 AM');
  assert.match(label(at(15, 0, 7), 'zh-CN'), /^今天, /u);
});

test('取这一轮助手消息的时间，没有记录时不显示', async (t) => {
  const browser = new Browser();
  t.after(() => browser.happyDOM.close());
  const more = browser.document.createElement('button') as unknown as Element;
  const turn = { memoizedProps: { timestampTurns: [] as unknown[] } };
  Object.assign(more, { __reactFiber$test: { memoizedProps: {}, return: turn } });
  assert.equal(replySentAt(more), null);
  turn.memoizedProps.timestampTurns = [
    { role: 'user', sentAtMs: 1000 },
    { role: 'assistant', sentAtMs: 2500.5 },
  ];
  assert.equal(replySentAt(more), 2500.5);
});
