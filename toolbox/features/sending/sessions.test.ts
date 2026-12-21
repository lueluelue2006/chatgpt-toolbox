import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import type { SendState } from '../../site/sending.ts';
import type { TurnObservation } from '../../site/turn-requests.ts';
import { Sessions } from './sessions.ts';

const start: TurnObservation = {
  kind: 'send',
  phase: 'dispatch',
  requestId: 'post',
  at: 1,
  dispatchedAt: 1,
  mode: 'chat',
  model: 'sample',
  effort: null,
  conversationId: null,
  messageId: 'message',
  httpStatus: null,
  terminal: false,
};
const end: TurnObservation = {
  ...start,
  phase: 'stream-end',
  conversationId: 'new',
  terminal: true,
  cleanStream: true,
  httpStatus: 200,
};
const empty: SendState = {
  turnKey: null,
  userId: null,
  userText: null,
  imageReady: false,
  busy: true,
  complete: false,
  failed: false,
};
const live = { ...empty, userId: 'message', turnKey: 'first', nativeReply: 'responding' as const };
const done = { ...empty, userId: 'message', turnKey: 'first', busy: false, complete: true };

function fixture(t: TestContext) {
  const win = new TestWindow({ url: 'https://chatgpt.com/' });
  t.after(() => win.happyDOM.close());
  const doc = win.document as unknown as Document;
  const root = doc.documentElement;
  root.setAttribute('data-theme-user-id', 'user');
  root.setAttribute('data-theme-account-id', 'a');
  const sessions = new Sessions(doc);
  const home = sessions.current();
  sessions.observe(start, empty);
  const navigate = (path: string) => win.history.pushState({}, '', path);
  navigate('/c/new');
  return { sessions, home, navigate, root };
}

test('首页发送先跳转、后渲染用户消息，末轮接回原网络请求，完成后可以自动发送', (t) => {
  const { sessions, home } = fixture(t);
  assert.equal(sessions.current(empty).run.requestId, null);
  sessions.observe({ ...start, phase: 'response', httpStatus: 200 }, live);
  const current = sessions.current(live);
  assert.equal(current, home);
  const { queue, run } = current;
  queue.add('下一条', run.anchorForQueue(live));
  assert.equal(run.canRelease(queue.anchor, live), false);
  sessions.observe(end, done);
  assert.equal(run.canRelease(queue.anchor, done), true);
});

test('流结束早于用户消息挂载，跳转前后入队的文字保持顺序，等待精确的消息标识', (t) => {
  const { sessions, home } = fixture(t);
  home.queue.add('甲', null);
  const provisional = sessions.current(empty);
  assert.equal(sessions.awaitingQueue, true);
  assert.equal(provisional.queue.items.length, 0);
  provisional.queue.add('乙', null);
  sessions.observe(end, empty);
  assert.equal(sessions.current({ ...done, userId: null }), provisional);
  assert.equal(sessions.current({ ...done, userId: 'other', turnKey: 'message' }), provisional);
  const current = sessions.current(done);
  assert.equal(current, home);
  assert.equal(sessions.awaitingQueue, false);
  assert.deepEqual(
    current.queue.items.map((item) => item.text),
    ['甲', '乙'],
  );
  assert.equal(current.queue.paused, '');
  current.run.sample(done);
  assert.equal(current.run.canRelease(done.turnKey, done), true);
});

test('只在新地址入队时保留新队列对象和手动暂停状态', (t) => {
  const { sessions, home } = fixture(t);
  const { queue } = sessions.current(empty);
  queue.add('新地址的消息', null);
  queue.paused = '手动暂停';
  const current = sessions.current({ ...live, userId: null, turnKey: 'message' });
  assert.equal(current, home);
  assert.equal(current.queue, queue);
  assert.equal(current.queue.paused, '手动暂停');
});

test('补认领不打断正在编辑的队列项，不解除首页原有的暂停', (t) => {
  const { sessions, home } = fixture(t);
  home.queue.add('甲', null);
  home.queue.paused = '手动暂停';
  const target = sessions.current(empty);
  target.queue.add('乙', null);
  target.queue.startEdit(target.queue.items[0]!.id);
  target.queue.editing!.text = '修改过的乙';
  assert.equal(sessions.current(live), target);
  target.queue.finishEdit(true);
  assert.equal(sessions.current(live), home);
  assert.equal(home.queue.items[1]?.text, '修改过的乙');
  assert.equal(home.queue.paused, '手动暂停');
});

test('用户消息匹配后才收到不同会话的结束回执，队列暂停', (t) => {
  const { sessions, home } = fixture(t);
  home.queue.add('甲', null);
  sessions.current(empty);
  assert.equal(sessions.current(live), home);
  sessions.observe({ ...end, conversationId: 'other' }, done);
  assert.ok(sessions.current(done).queue.paused);
});

for (const reason of ['切换账户', '再次切页', '新请求', '服务器会话不符', '停用功能']) {
  test('首页消息尚未挂载时' + reason + '，迟到的标识不能接管其他队列', (t) => {
    const { sessions, home, root, navigate } = fixture(t);
    home.queue.add('原队列', null);
    sessions.current(empty);
    if (reason === '切换账户') root.setAttribute('data-theme-account-id', 'b');
    if (reason === '再次切页') navigate('/c/other');
    if (reason === '新请求')
      sessions.observe({ ...start, requestId: 'another', messageId: 'different' }, empty);
    if (reason === '服务器会话不符') sessions.observe({ ...end, conversationId: 'other' }, empty);
    if (reason === '停用功能') sessions.suspend();
    const current = sessions.current(live);
    assert.notEqual(current, home);
    assert.equal(sessions.awaitingQueue, false);
    assert.equal(current.queue.items.length, 0);
    root.setAttribute('data-theme-account-id', 'a');
    navigate('/');
    assert.equal(sessions.current(empty), home);
    assert.equal(home.queue.items[0]?.text, '原队列');
    assert.ok(home.queue.paused);
  });
}
