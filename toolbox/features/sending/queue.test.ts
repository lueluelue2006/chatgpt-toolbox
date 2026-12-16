import assert from 'node:assert/strict';
import test from 'node:test';
import type { SendState } from '../../site/sending.ts';
import { isTurnCompleteEvidence } from '../../site/sending/completion.ts';
import type { TurnObservation } from '../../site/turn-requests.ts';
import { modelSignature, requiresApproval } from './confirmation.ts';
import { Generation } from './generation.ts';
import { ConversationQueue } from './queue-state.ts';

function view(changes: Partial<SendState> = {}): SendState {
  return {
    turnKey: 'one',
    userId: 'initial',
    userText: null,
    busy: true,
    complete: false,
    failed: false,
    imageReady: false,
    ...changes,
  };
}

function network(changes: Partial<TurnObservation> = {}): TurnObservation {
  return {
    kind: 'send',
    phase: 'dispatch',
    requestId: 'r1',
    at: 0,
    dispatchedAt: 0,
    mode: 'chat',
    model: 'sample',
    effort: null,
    conversationId: 'chat',
    messageId: 'initial',
    httpStatus: null,
    terminal: false,
    cleanStream: changes.phase === 'stream-end',
    ...changes,
  };
}

test('长回复的分隔线、第一段正文和回到思考期间都不提前放行；真正结束后才能发下一项', () => {
  const run = new Generation();
  const initial = view();
  run.observe(network(), initial);
  const middle = view({ complete: true, busy: false, userText: '同轮已显示第一段正文' });
  assert.equal(run.canRelease('one', middle), false);
  run.observe(network({ phase: 'stream-end', terminal: false }), middle);
  assert.equal(run.canRelease('one', middle), false);
  run.observe(network({ kind: 'resume', requestId: 'r2' }), initial);
  run.observe(
    network({ kind: 'resume', requestId: 'r2', phase: 'stream-end', terminal: true }),
    initial,
  );
  assert.equal(run.canRelease('one', initial), false);
  assert.equal(run.canRelease('one', middle), true);
  run.observe(network({ phase: 'stream-error' }), middle);
  assert.equal(run.canRelease('one', middle), true);
});

test('纯图可连排两条，同轮已解码成图、官网完成和干净传输结束后才发，不等文字', () => {
  const run = new Generation();
  const queue = new ConversationQueue();
  run.observe(network(), view());
  queue.add('第一条', 'one');
  queue.add('第二条', 'one');
  const end = view({ complete: true, busy: false, imageReady: true });
  assert.equal(run.canRelease(queue.anchor, end), false);
  run.observe(network({ phase: 'stream-end' }), end);
  assert.equal(run.canRelease(queue.anchor, { ...end, imageReady: false }), false);
  assert.equal(run.canRelease(queue.anchor, end), true);
  assert.equal(run.activeForInput(end), false);
  assert.deepEqual(
    queue.items.map((item) => item.text),
    ['第一条', '第二条'],
  );
  assert.equal(queue.begin('send', 'one')?.text, '第一条');
  assert.equal(queue.begin('send', 'one'), null);
});

test('无整轮控制帧的最终正文要求末个 final 消息、干净 EOF 与官网同一末轮同时满足', () => {
  const state = view({ complete: true, busy: false });
  const stream = {
    ended: true,
    terminal: false,
    failed: false,
    stopped: false,
    finalAssistant: true,
    cleanStream: true,
  };
  assert.equal(isTurnCompleteEvidence('one', state, stream), true);
  assert.equal(isTurnCompleteEvidence('one', state, { ...stream, cleanStream: false }), false);
  assert.equal(isTurnCompleteEvidence('one', state, { ...stream, finalAssistant: false }), false);
  assert.equal(isTurnCompleteEvidence('one', { ...state, busy: true }, stream), false);
  assert.equal(isTurnCompleteEvidence('other-branch', state, stream), false);
});

test('收尾时才入队且错过原请求，等同一轮的最终答案和输入框都就绪才放行', () => {
  const run = new Generation();
  const live = view({ nativeReply: 'responding' });
  const idle = view({ busy: false, complete: true });
  const done = { ...idle, nativeReply: 'complete' as const };
  const anchor = run.anchorForQueue(live);
  assert.equal(anchor, 'one');
  assert.equal(run.canRelease(anchor, idle), false);
  assert.equal(run.canRelease(anchor, { ...done, busy: true }), false);
  assert.equal(run.canRelease(anchor, { ...done, turnKey: 'other' }), false);
  assert.equal(run.canRelease(anchor, done), true);
  run.observe(network({ kind: 'stop' }), live);
  assert.equal(run.canRelease(anchor, done), false);
});

test('刚点发送仍挂着上一轮的操作栏时，不把旧答案用作新一轮的回执', () => {
  const run = new Generation();
  const old = view({ turnKey: 'old', busy: true, complete: true });
  assert.equal(run.anchorForQueue(old), null);
  run.sample({ ...old, busy: false, nativeReply: 'complete' });
  assert.equal(run.turn, null);
  const next = view({ turnKey: 'new', busy: false, complete: true, nativeReply: 'complete' });
  run.sample(next);
  assert.equal(run.turn, 'new');
  assert.equal(run.canRelease(run.turn, next), true);
  const tracked = new Generation();
  tracked.observe(network(), view({ turnKey: 'new' }));
  tracked.observe(network({ phase: 'stream-error' }), next);
  assert.equal(tracked.canRelease('new', next), false);
});

test('相同文本的两条队列消息各需要自己的原生派发、成功回执和新轮次，重复回执不重复出队', () => {
  const queue = new ConversationQueue();
  queue.add('相同内容', 'one');
  queue.add('相同内容', 'one');
  queue.begin('send', 'one');
  queue.attempt!.clicked = true;
  queue.observe(network({ origin: 'message-edit', requestId: 'edit', messageId: 'edited' }));
  assert.equal(queue.attempt!.requestId, null);
  queue.observe(network({ requestId: 'q1', messageId: 'new1' }));
  const next = view({ turnKey: 'two', userId: 'new1', userText: '相同内容' });
  assert.equal(queue.acknowledge(next), false);
  queue.observe(
    network({ requestId: 'q1', messageId: 'new1', phase: 'response', httpStatus: 200 }),
  );
  assert.equal(queue.acknowledge(view({ userText: '相同内容' })), false);
  assert.equal(queue.acknowledge(next), true);
  assert.equal(queue.acknowledge(next), false);
  assert.equal(queue.items.length, 1);
  queue.begin('send', 'two');
  queue.attempt!.clicked = true;
  queue.observe(network({ requestId: 'q2', messageId: 'new2' }));
  queue.observe(
    network({ requestId: 'q2', messageId: 'new2', phase: 'response', httpStatus: 200 }),
  );
  assert.equal(queue.acknowledge(next), false);
  assert.equal(queue.acknowledge(view({ turnKey: 'three', userId: 'new2' })), true);
  assert.equal(queue.items.length, 0);
});

test('第一条回执晚于暂停或切页，核销第一条后第二条仍然暂停', () => {
  const queue = new ConversationQueue();
  queue.add('第一条', 'one');
  queue.add('第二条', 'one');
  queue.begin('send', 'one');
  queue.attempt!.clicked = true;
  queue.observe(network({ messageId: 'new' }));
  queue.paused = '已暂停';
  queue.observe(network({ messageId: 'new', phase: 'response', httpStatus: 200 }));
  assert.equal(queue.acknowledge(view({ turnKey: 'next', userId: 'new' })), true);
  assert.equal(queue.paused, '已暂停');
  assert.equal(queue.items[0].text, '第二条');
  assert.equal(queue.begin('send', 'next'), null);
});

test('编辑草稿独立保存，取消、空白和手动发送不会改变原文', () => {
  const queue = new ConversationQueue();
  queue.add('原文', 'one');
  queue.startEdit(queue.items[0].id);
  queue.editing!.text = ' ';
  queue.finishEdit(true);
  assert.ok(queue.editing);
  assert.equal(queue.begin('send', 'one'), null);
  queue.finishEdit(false);
  assert.equal(queue.begin('send', 'one')?.text, '原文');
});

test('本地发前核验明确拦截时，队首保留且可继续；已有网络派发的队首仍等待官网', () => {
  const queue = new ConversationQueue();
  queue.add('待发送', 'one');
  const head = queue.begin('send', 'one');
  queue.attempt!.clicked = true;
  queue.blocked(network(), '待确认模型');
  assert.equal(queue.items[0], head);
  assert.equal(queue.attempt, null);
  assert.equal(queue.paused, '待确认模型');
  queue.paused = '';
  queue.begin('send', 'one');
  queue.attempt!.clicked = true;
  queue.observe(network());
  queue.blocked(network(), '无关的失败');
  assert.equal(queue.attempt!.requestId, 'r1');
  assert.equal(queue.paused, '');
});

test('工具续传、重生成、原来那条用户消息和它们的旧回执不能认领刚回填的队首', () => {
  const queue = new ConversationQueue();
  queue.add('相同内容', 'one');
  queue.begin('send', 'one', 'initial');
  const attempt = queue.attempt!;
  attempt.clicked = true;
  for (const old of [
    { internalContinuation: true },
    { operation: 'continue' },
    { operation: 'variant' },
    { origin: 'other' as const },
    { messageId: 'initial' },
    { messageId: 'one' },
    { messageId: null },
  ]) {
    const event = network({ requestId: 'old', messageId: 'foreign', ...old });
    queue.observe(event);
    queue.blocked(event, '上轮请求');
    queue.observe({ ...event, phase: 'response', httpStatus: 200 });
    assert.equal(queue.attempt, attempt);
    assert.equal(attempt.requestId, null);
    assert.equal(queue.paused, '');
  }
  const post = network({ origin: 'composer', operation: 'next', messageId: 'fresh' });
  queue.observe(post);
  queue.observe({ ...post, requestId: 'old', phase: 'response', httpStatus: 200 });
  assert.equal(attempt.accepted, false);
  queue.observe({ ...post, phase: 'response', httpStatus: 200 });
  assert.equal(queue.acknowledge(view({ userId: 'fresh', userText: '相同内容' })), false);
  assert.equal(queue.acknowledge(view({ turnKey: 'two', userId: 'fresh' })), true);
});

test('工具回传仍属原来那次生成，原连接干净结束后只认官网已提交的同轮最终答案', () => {
  const run = new Generation();
  run.observe(network(), view());
  run.observe(network({ phase: 'stream-end' }), view());
  const tool = network({ internalContinuation: true, requestId: 'tool', messageId: null });
  run.observe(tool, view());
  run.observe({ ...tool, phase: 'stream-end', terminal: true }, view());
  assert.equal(run.requestId, 'r1');
  const ready = view({ complete: true, busy: false });
  assert.equal(run.canRelease('one', ready), false);
  assert.equal(run.canRelease('one', { ...ready, nativeReply: 'complete' }), true);
  assert.equal(run.canRelease('one', { ...ready, turnKey: 'two', nativeReply: 'complete' }), false);
});

test('断流、取消或切换分支均保留消息；用户核对结果前无法重试已点击的队首', () => {
  const run = new Generation();
  run.observe(network(), view());
  run.observe(network({ phase: 'stream-error' }), view());
  const complete = view({ busy: false, complete: true, imageReady: true });
  assert.equal(run.canRelease('one', complete), false);
  run.observe(network({ kind: 'resume', requestId: 'resume-a' }), view());
  run.observe(
    network({ kind: 'resume', requestId: 'resume-a', phase: 'stream-end', terminal: true }),
    complete,
  );
  assert.equal(run.canRelease('one', { ...complete, turnKey: 'older-branch' }), false);
  assert.equal(run.canRelease('one', complete), true);
  run.observe(network({ kind: 'stop', requestId: 'stop-r' }), complete);
  assert.equal(run.canRelease('one', complete), false);
  const queue = new ConversationQueue();
  queue.add('待核对', 'one');
  queue.begin('send', 'one');
  queue.attempt!.clicked = true;
  queue.observe(network());
  queue.observe(network({ phase: 'network-error' }));
  assert.equal(queue.begin('send', 'one'), null);
  assert.equal(queue.remove(queue.items[0]!.id), false);
  queue.resolveUncertain(false);
  assert.equal(queue.attempt, null);
  assert.equal(queue.items.length, 1);
  assert.ok(queue.paused);
});

test('流中断后不相关会话的续传终态不能放行，图片出现也不能覆盖真实停止操作', () => {
  const run = new Generation();
  run.observe(network(), view());
  run.observe(network({ phase: 'stream-error' }), view());
  run.observe(
    network({ kind: 'resume', requestId: 'other', conversationId: 'else', messageId: 'different' }),
    view(),
  );
  run.observe(
    network({ kind: 'resume', requestId: 'other', phase: 'stream-end', terminal: true }),
    view(),
  );
  assert.equal(
    run.canRelease('one', view({ complete: true, busy: false, imageReady: true })),
    false,
  );
  assert.equal(
    isTurnCompleteEvidence('one', view({ complete: true, busy: false, imageReady: true }), {
      ended: true,
      terminal: false,
      failed: false,
      stopped: true,
    }),
    false,
  );
});

test('一条取消的 Pro 发送不消费队首，并且5.6 Pro 与 6 Pro 的发送/停止分别判断', () => {
  const queue = new ConversationQueue();
  queue.add('保留草稿', 'one');
  queue.begin('send', 'one');
  queue.cancelPreparation('已取消');
  assert.equal(queue.items[0]!.text, '保留草稿');
  assert.equal(queue.attempt, null);
  const low = { label: '5.6 Pro', model: 'gpt-5-6-pro', pro: true, effort: null };
  const high = { label: '6 Pro', model: 'gpt-6-pro', pro: true, effort: null };
  const luna = { model: 'gpt-6-luna-wm', effort: 'min' };
  assert.equal(requiresApproval('send', low, null), false);
  assert.equal(requiresApproval('send', high, null), true);
  assert.equal(requiresApproval('steer', null, null), true);
  assert.equal(requiresApproval('steer', low, high), true);
  assert.equal(requiresApproval('steer', high, luna), false);
  // 合并后的 Pro 是强度 ultra，模型名里没有 pro。同一模型的其他强度不需要确认。
  const astra = { label: '6.3 Astra · Pro', model: 'gpt-6.3-astra-wm', pro: true, effort: 'ultra' };
  const light = { ...astra, label: '6.3 Astra · Light', pro: false, effort: 'min' };
  assert.equal(requiresApproval('send', astra, null), true);
  assert.equal(requiresApproval('send', light, null), false);
  assert.equal(requiresApproval('steer', light, astra), true);
  assert.equal(requiresApproval('stop', light, astra), true);
  assert.notEqual(modelSignature(astra), modelSignature(light));
  assert.equal(requiresApproval('stop', low, low), true);
  assert.equal(requiresApproval('stop', low, high), true);
  assert.equal(requiresApproval('stop', high, luna), false);
});

test('调序按消息 ID 区分重复内容，禁止越界、挪动发送中的队首或打断编辑', () => {
  const queue = new ConversationQueue();
  for (const text of ['A', 'B', 'B']) queue.add(text, 'one');
  assert.equal(queue.move(1, -1), false);
  assert.equal(queue.move(3, 1), false);
  queue.startEdit(2);
  assert.equal(queue.move(3, -1), false);
  queue.finishEdit(false);
  queue.begin('send', 'one');
  assert.equal(queue.move(1, 1), false);
  assert.equal(queue.move(2, -1), false);
  assert.equal(queue.move(3, -1), true);
  assert.deepEqual(
    queue.items.map((i) => i.id),
    [1, 3, 2],
  );
});
