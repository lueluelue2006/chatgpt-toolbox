import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { readReadingFrame } from './reading.ts';
import { readSendState } from './sending.ts';
import { timelineTail } from './timeline-tail.ts';

test('阅读锁留在旧消息时，计时和队列共同跟随官网当前分支真实的末轮', async () => {
  const win = new TestWindow({ url: 'https://chatgpt.com/c/branch' });
  try {
    const doc = win.document as unknown as Document;
    doc.body.innerHTML =
      '<main data-app-shell-active-page="true"><div data-turn-key="older" data-talvt-turn-state="complete"></div></main>';
    const node = doc.querySelector('[data-turn-key]')!;
    const user = '00000000-0000-4000-8000-000000000001';
    const turn = {
      status: 'in_progress',
      items: [
        { type: 'user-message', messageId: user, message: '测试队首' },
        { type: 'assistant-message', content: '第一段' },
        { type: 'chatgpt-reasoning-group' },
      ],
    };
    const row = { turn, isMostRecentTurn: true, turnKey: 'latest', conversationId: 'branch' };
    const root = { memoizedProps: { rows: [row], onTurnLayoutReady() {} } };
    Object.assign(node, { __reactFiber$test: { return: root } });
    const live = readReadingFrame(doc);
    assert.equal(live.turn, null);
    assert.equal(live.thinking, true);
    assert.equal(live.output, true);
    assert.equal(live.turnKey, 'latest');
    assert.equal(live.complete, false);
    turn.status = 'complete';
    assert.equal(readReadingFrame(doc).complete, true);
    assert.equal(readSendState(doc, { includeUserText: true }).userText, '测试队首');
    assert.equal(readSendState(doc).userText, null);
    row.conversationId = 'unrelated';
    assert.equal(readSendState(doc).turnKey, 'older');
  } finally {
    await win.happyDOM.close();
  }
});

test('只有当前分支已提交的最终答复能接管漏掉开头的队列', async () => {
  const win = new TestWindow({ url: 'https://chatgpt.com/c/branch' });
  try {
    const doc = win.document as unknown as Document;
    doc.body.innerHTML =
      '<main data-app-shell-active-page="true"><div data-turn-key="last"></div></main>';
    const message = { type: 'assistant-message', phase: 'commentary', completed: true };
    const turn = {
      status: 'complete',
      items: [{ type: 'user-message', messageId: 'user' }, message],
    };
    const row = {
      turn,
      turnKey: 'last',
      isMostRecentTurn: true,
      conversationId: 'branch',
      hasStreamingFinalText: false,
      showPendingLoadingMessage: false,
      errorMessage: '',
    };
    Object.assign(doc.querySelector('[data-turn-key]')!, {
      __reactFiber$test: { memoizedProps: { rows: [row], onTurnLayoutReady() {} } },
    });
    const final = () => timelineTail(doc).finalAnswer;
    assert.equal(final(), false);
    message.phase = 'final_answer';
    assert.equal(final(), true);
    message.completed = false;
    assert.equal(final(), false);
    message.completed = true;
    row.hasStreamingFinalText = true;
    assert.equal(final(), false);
    row.hasStreamingFinalText = false;
    turn.status = 'in_progress';
    assert.equal(final(), false);
    turn.status = 'complete';
    row.errorMessage = 'interrupted';
    assert.equal(final(), false);
    row.errorMessage = '';
    row.conversationId = 'another';
    assert.equal(final(), false);
    row.conversationId = 'local-chatgpt:other';
    const owner = {
      conversationId: row.conversationId,
      composerConversationId: row.conversationId,
      scrollStateConversationId: 'branch',
    };
    const node = doc.querySelector('[data-turn-key]')!;
    Object.assign(node, {
      __reactFiber$test: {
        memoizedProps: { rows: [row], onTurnLayoutReady() {} },
        return: { memoizedProps: owner },
      },
    });
    assert.equal(final(), true);
    owner.composerConversationId = 'local-chatgpt:different';
    assert.equal(final(), false);
    owner.composerConversationId = row.conversationId;
    owner.scrollStateConversationId = 'elsewhere';
    assert.equal(final(), false);
  } finally {
    await win.happyDOM.close();
  }
});
