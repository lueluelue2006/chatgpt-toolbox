import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { ReadingSurface } from '../../site/reading-position.ts';
import { StreamJoin } from './join-stream.ts';

function page(t: TestContext) {
  const browser = new TestWindow({ url: 'https://chatgpt.com/c/one' });
  t.after(() => browser.happyDOM.close());
  const doc = (browser as unknown as Window).document;
  doc.body.innerHTML =
    '<main data-app-shell-active-page="true"><div id="host"><article data-turn-key="t"></article></div></main>';
  const turn = { status: 'in_progress', items: [{ type: 'user-message', messageId: 'q' }] };
  const row = { turn, turnKey: 't', isMostRecentTurn: true, conversationId: 'one' };
  Object.assign(doc.querySelector('article')!, {
    __reactFiber$test: { memoizedProps: { rows: [row], onTurnLayoutReady() {} } },
  });
  const host = doc.querySelector<HTMLElement>('#host')!;
  const size = { height: 1000 };
  Object.defineProperties(host, {
    clientHeight: { value: 500 },
    scrollHeight: { get: () => size.height },
  });
  const surface: ReadingSurface = { page: doc.querySelector('main')!, host, route: 'one' };
  const join = new StreamJoin(doc);
  let now = 0;
  const step = (height: number, top = height - 500) => {
    size.height = height;
    host.scrollTop = top;
    now += 120;
    return join.waiting(surface, now);
  };
  return { turn, step, join };
}

test('刷新正在生成的对话：补齐后文之前不锁，只剩跟着新字滚动时接手', (t) => {
  const { step } = page(t);
  // 先挂出刷新前的旧内容，量高度时也会长一点，然后停了近一秒。
  step(3310);
  step(3378);
  for (let i = 0; i < 9; i++) assert.notEqual(step(3380), null);
  // 补齐后文是一大跳，重新开始等。
  let height = 7194;
  assert.equal(step(height), 120);
  let waited = 0;
  while (step((height += 26)) !== null) waited++;
  assert.ok(waited >= 6 && waited <= 9, String(waited));
});

test('后文分成几小段补齐时等它补完；模型一直写得很快也不会无限等下去', (t) => {
  const { step } = page(t);
  let height = 24434;
  step(height);
  for (let i = 0; i < 8; i++) step(height);
  for (let i = 0; i < 8; i++) assert.notEqual(step((height += 208)), null);
  let waited = 0;
  while (step((height += 26)) !== null) waited++;
  assert.ok(waited >= 6 && waited <= 9, String(waited));

  const fast = page(t);
  waited = 0;
  while (fast.step((height += 208)) !== null) waited++;
  assert.ok(waited > 15 && waited < 30, String(waited));
});

test('官网的滚动比正文变长晚一帧时照样能接手', (t) => {
  const { step } = page(t);
  let height = 5000;
  step(height);
  let waited = 0;
  // 这一次还没滚，下一次连着滚两行。
  while (step((height += 26), height - 500 - (waited % 2 ? 0 : 26)) !== null)
    assert.ok(++waited < 12);
});

test('官网还在挪位置、没在生成或只是在思考时都不接手', (t) => {
  const { turn, step, join } = page(t);
  // 正文没长，位置却一直变，是官网在恢复历史位置或把新问题顶上去。
  for (let i = 0; i < 20; i++) assert.equal(step(4000 + i, 1000 + i * 40), 120);
  for (let i = 0; i < 20; i++) assert.notEqual(step(5000), null);
  assert.equal(step(5000), Infinity);
  join.reset();
  turn.status = 'complete';
  for (let i = 0; i < 20; i++) assert.equal(step(5000 + i * 26), Infinity);
});
