import assert from 'node:assert/strict';
import test from 'node:test';
import { knownParent, olderPage } from './conversation-history.ts';
import { requestMetadata } from './turn-metadata.ts';

const id = '11111111-2222-4333-8444-555555555555';
test('只扩大官网指定的向前一页，游标、原始 URL、首屏及低内存路径均保留', () => {
  const page = new URL(
    `https://chatgpt.com/backend-api/conversations/${id}/messages?before=a%2Fb&num_turns=10&include_has_versions=true`,
  );
  const next = new URL(olderPage(page, false)!);
  assert.equal(next.searchParams.get('before'), 'a/b');
  assert.equal(next.searchParams.get('include_has_versions'), 'true');
  assert.equal(next.searchParams.get('num_turns'), '20');
  assert.equal(page.searchParams.get('num_turns'), '10');
  assert.equal(olderPage(page, true), null);
  page.searchParams.delete('before');
  assert.equal(olderPage(page, false), null);
  page.searchParams.set('before', 'b');
  page.pathname = `/backend-api/conversations/${id}`;
  assert.equal(olderPage(page, false), null);
});
test('只有同一会话的分页占位符才标记成不能用于保存编辑的父节点', () => {
  const from = (p: string) =>
    requestMetadata(
      JSON.stringify({ action: 'next', conversation_id: id, parent_message_id: p }),
      `/c/${id}`,
    );
  assert.equal(from('paginated-root:' + id).paginationParent, true);
  assert.equal(from(id).paginationParent, undefined);
  assert.equal(from(id).parentMessageId, id);
  assert.equal(from('paginated-root:different').paginationParent, undefined);
});
test('从完整记录区分真正的首发根、可编辑的同父版本和缺失的父节点', () => {
  const author = { role: 'user' };
  const user = (parent: string | null) => ({ parent, message: { author } });
  const tree = {
    mapping: { original: user('root'), edited: user('root'), root: { parent: null } },
  };
  assert.deepEqual(knownParent(tree, 'original'), { id: 'original', parent: 'root' });
  assert.deepEqual(knownParent(tree, 'edited'), { id: 'edited', parent: 'root' });
  assert.deepEqual(knownParent({ mapping: { old: user(null) } }, 'old'), {
    id: 'old',
    parent: null,
  });
  assert.equal(knownParent({ mapping: { tail: user('absent') } }, 'tail'), null);
});
