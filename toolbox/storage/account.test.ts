import assert from 'node:assert/strict';
import test from 'node:test';
import { deriveScopeId } from './account.ts';

test('同一用户的两个工作区得到不同匿名键，重新加载保持一致', async () => {
  const first = await deriveScopeId(crypto, 'sample-user', 'first-workspace');
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.equal(first, await deriveScopeId(crypto, 'sample-user', 'first-workspace'));
  assert.notEqual(first, await deriveScopeId(crypto, 'sample-user', 'second-workspace'));
  assert.notEqual(first, await deriveScopeId(crypto, 'other-user', 'first-workspace'));
});
