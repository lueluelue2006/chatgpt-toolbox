import assert from 'node:assert/strict';
import test from 'node:test';
import type { TurnObservation } from '../../site/turn-metadata.ts';
import { ReplyLedger, type ClockFrame } from './reply-ledger.ts';
import {
  elapsed,
  endTiming,
  imageProgress,
  observeVisiblePhase,
  startTiming,
} from './timer-state.ts';

const prior: ClockFrame = {
  conversation: 'one',
  turnKey: 'old-turn',
  userId: 'old-user',
  busy: false,
  complete: true,
  failed: false,
  thinking: false,
  output: true,
  imagePending: false,
  imageReady: false,
  imagePercent: null,
};
const live: ClockFrame = {
  ...prior,
  turnKey: 'new-turn',
  userId: 'new-user',
  busy: true,
  complete: false,
  output: false,
};
function event(at: number, patch: Partial<TurnObservation> = {}): TurnObservation {
  return {
    requestId: 'req',
    kind: 'send',
    phase: 'dispatch',
    at,
    dispatchedAt: at,
    mode: 'chat',
    model: null,
    effort: null,
    conversationId: 'one',
    messageId: 'new-user',
    httpStatus: null,
    terminal: false,
    ...patch,
  };
}

test('长答先输出，分隔线后继续思考再输出，首个阶段时间不重置且只在整轮完成时停止', () => {
  const ledger = new ReplyLedger();
  // 打字时官网就会准备连接，只有按下发送才是计时起点。
  ledger.observeRequest(event(200, { kind: 'prepare', requestId: 'prep' }), prior);
  ledger.submitted(800);
  ledger.observeRequest(event(1000), prior);
  const reply = ledger.observePage(prior, 1000, false)!;
  assert.equal(reply.turnKey, null);
  assert.equal(reply.timing.outputAt, null, '上一轮的可见正文不能启动这次输出计时');
  ledger.observePage({ ...live, thinking: true }, 2000, true);
  ledger.observePage({ ...live, output: true }, 4000, true);
  // 官网在段落分界可以瞬间移除 Stop，或显示某个已完成小段。此时传输仍在进行。
  ledger.observePage({ ...live, output: true, busy: false, complete: true }, 5000, true);
  assert.equal(reply.timing.ended, null);
  ledger.observePage({ ...live, output: true, thinking: true }, 6500, true);
  assert.equal(reply.stage, '继续思考');
  assert.equal(reply.timing.thinkingAt, 2000);
  assert.equal(reply.timing.outputAt, 4000);
  ledger.observePage({ ...live, output: true }, 8500, true);
  assert.equal(reply.stage, '输出中');
  ledger.observeRequest(event(9000, { phase: 'stream-end', terminal: true }), live);
  ledger.observePage({ ...live, output: true }, 9100, false);
  assert.equal(reply.timing.ended, null, '流已结束但页面还在生成');
  ledger.observePage({ ...live, output: true, busy: false, complete: true }, 9300, true);
  assert.deepEqual(reply.timing.ended, { at: 9300, reason: 'complete' });
  assert.equal(elapsed(reply.timing, 20_000), 8500, '总耗时包含已观察到的发送准备');
});

test('普通干净 EOF 与断流都不能结束长答，续传后保留原起点并忽略原流迟到的错误', () => {
  const ledger = new ReplyLedger();
  ledger.observeRequest(event(1000), prior);
  const reply = ledger.observePage({ ...live, output: true }, 1800, true)!;
  ledger.observeRequest(event(4000, { phase: 'stream-end', cleanStream: true }), live);
  ledger.observePage({ ...live, busy: false, complete: true, output: true }, 4100, true);
  assert.equal(reply.timing.ended, null);
  ledger.observeRequest(event(4500, { phase: 'stream-error' }), live);
  assert.equal(elapsed(reply.timing, 8000), 3500);
  ledger.observeRequest(event(9000, { kind: 'resume', requestId: 'resume' }), live);
  ledger.observePage({ ...live, busy: true, output: true }, 9500, true);
  ledger.observeRequest(event(9550, { phase: 'network-error' }), live);
  assert.equal(reply.timing.waiting, null);
  ledger.observeRequest(
    event(12500, { kind: 'resume', requestId: 'resume', phase: 'stream-end', terminal: true }),
    live,
  );
  ledger.observePage({ ...live, busy: false, complete: true, output: true }, 12700, true);
  assert.equal(elapsed(reply.timing, 14000), 11700);
  assert.equal(reply.timing.outputAt, 1800);
});

test('纯图只在同轮结果图已加载并确认结束时停止，紧接着的下一次发送单独计时', () => {
  const ledger = new ReplyLedger();
  ledger.observeRequest(event(1000), prior);
  const reply = ledger.observePage({ ...live, imagePending: true }, 1800, true)!;
  ledger.observeRequest(
    event(8100, { phase: 'stream-end', terminal: false, cleanStream: true }),
    live,
  );
  const completed = { ...live, busy: false, complete: true };
  ledger.observePage(completed, 8200, true);
  assert.equal(reply.timing.ended, null);
  const image = { ...completed, imageReady: true };
  ledger.observePage(image, 8350, true);
  assert.equal(reply.timing.outputAt, 8350);
  assert.deepEqual(reply.timing.ended, { at: 8350, reason: 'complete' });
  ledger.observeRequest(event(8400, { requestId: 'next', messageId: 'next-user' }), image);
  const next = ledger.observePage(image, 8450, false)!;
  assert.equal(next.timing.ended, null);
  assert.equal(next.timing.outputAt, null);
});

test('切换到其他对话时不会错用旧回执，原会话的 Steer 也不开新计时', () => {
  const ledger = new ReplyLedger();
  ledger.observeRequest(event(1000), prior);
  const a = ledger.observePage({ ...live, thinking: true }, 1250, true)!;
  const other = { ...prior, conversation: 'two', turnKey: 'second-old' };
  assert.equal(ledger.observePage(other, 1400, true), null);
  ledger.observeRequest(event(1500, { kind: 'steer', requestId: 'steer' }), live);
  ledger.observeRequest(
    event(1600, { kind: 'steer', requestId: 'steer', phase: 'stream-end', terminal: true }),
    live,
  );
  ledger.observePage({ ...live, output: true, busy: false, complete: true }, 1700, true);
  assert.equal(a.timing.ended, null);
  const foreign = { ...live, conversation: 'two', turnKey: 'second-now', userId: 'other-user' };
  ledger.observeRequest(
    event(1800, { conversationId: 'two', requestId: 'other', messageId: 'other-user' }),
    other,
  );
  const b = ledger.observePage(foreign, 1900, true)!;
  ledger.observeRequest(event(1950, { phase: 'stream-end', terminal: true }), foreign);
  assert.equal(b.stream.ended, false);
  assert.equal(ledger.current(live), a);
});

test('生图时显示官网的百分比，生成第二张会重新出现，结束后不留', () => {
  const timer = startTiming(1000, null);
  const phase = { ...prior, output: false };
  observeVisiblePhase(timer, { ...phase, imagePending: true }, 2000);
  assert.equal(imageProgress(timer), '生图中');
  observeVisiblePhase(timer, { ...phase, imagePending: true, imagePercent: 34 }, 3000);
  assert.equal(imageProgress(timer), '生图 34%');
  observeVisiblePhase(timer, { ...phase, imageReady: true }, 4000);
  assert.equal(imageProgress(timer), null);
  observeVisiblePhase(timer, { ...phase, imagePending: true, imagePercent: 3 }, 5000);
  assert.equal(imageProgress(timer), '生图 3%');
  endTiming(timer, 6000, 'complete');
  assert.equal(imageProgress(timer), null);
});

test('临时会话已有服务器 ID 但地址仍在首页时，按用户轮次继续计时；下一张空首页没有旧数字', () => {
  const ledger = new ReplyLedger();
  const home = {
    ...prior,
    conversation: null,
    turnKey: null,
    userId: null,
    complete: false,
    output: false,
  };
  ledger.observeRequest(event(1000), home);
  const reply = ledger.observePage(home, 1000, false)!;
  const row = { ...live, conversation: null, thinking: true };
  assert.equal(ledger.observePage(row, 1200, true), reply);
  assert.equal(reply.timing.thinkingAt, 1200);
  ledger.observeRequest(event(1800, { phase: 'stream-end', terminal: true }), row);
  ledger.observePage(
    { ...row, thinking: false, output: true, busy: false, complete: true },
    1900,
    true,
  );
  assert.equal(reply.timing.ended?.at, 1900);
  assert.equal(ledger.current(home), null);
});
