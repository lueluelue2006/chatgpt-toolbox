import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import {
  branchAt,
  matchingReply,
  nextBranchAction,
  type BranchPoint,
} from '../../site/tools/branch-menu.ts';
import { durableConversation, prepareBranch, takeBranch } from './branch-transfer.ts';

test('同一来源同时 Fork 两次，各自只领取一次，刷新或复制链接不会重放', async (t) => {
  const base = 'https://chatgpt.com/c/example';
  const browser = new Browser({ url: base });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  win.sessionStorage.setItem('cgt-dev', '1');
  const point: BranchPoint = { turn: 'turn-1', reply: 'reply-1', fraction: 0.4 };
  const a = prepareBranch(win, point);
  const b = prepareBranch(win, { ...point, turn: 'turn-2' });
  assert.notEqual(a.url.hash, b.url.hash);
  assert.equal(a.url.search, '');
  assert.equal(a.url.hash.includes(point.reply!), false);
  browser.happyDOM.setURL('https://chatgpt.com/c/other' + a.url.hash);
  assert.equal(await takeBranch(win), null);
  browser.happyDOM.setURL(a.url.href);
  assert.deepEqual(await takeBranch(win), point);
  assert.equal(win.location.hash, '#cgt-dev');
  browser.happyDOM.setURL(a.url.href);
  assert.equal(await takeBranch(win), null);
  browser.happyDOM.setURL(b.url.href);
  assert.deepEqual(await takeBranch(win), { ...point, turn: 'turn-2' });
  assert.equal(durableConversation('/c/local-chatgpt%3Aabc'), false);
  assert.equal(durableConversation('/g/g-example/c/abc-123'), true);
  a.discard();
  b.discard();
});

test('分支绑定到打开原生菜单的那条回复，同轮另一条回复和正文的同名菜单均不代选', async (t) => {
  const browser = new Browser({ url: 'https://chatgpt.com/c/example' });
  t.after(() => browser.happyDOM.close());
  const doc = browser.document as unknown as Document;
  doc.body.innerHTML = `
    <main data-app-shell-active-page="true"><section data-turn-key="turn-2">
      <button id="first" aria-haspopup="menu" aria-label="More actions"></button>
      <button id="second" aria-haspopup="menu" aria-label="More actions" aria-controls="root"></button>
      <div data-markdown-text-style="assistant-message"><div role="menuitem" id="fake">Branch in new chat</div></div>
    </section></main>
    <div role="menu" data-radix-menu-content id="root" aria-labelledby="second">
      <div role="menuitem">Today, 5:10 AM</div><div role="menuitem">Retry</div>
      <div role="menuitem" id="branch">Branch in new chat</div>
    </div>`;
  for (const id of ['first', 'second']) {
    Object.assign(doc.getElementById(id)!, {
      __reactFiber$test: { memoizedProps: { assistantItem: { messageId: id } } },
    });
  }
  const second = doc.querySelector<HTMLButtonElement>('#second')!;
  const branch = doc.getElementById('branch')!;
  const choice = branchAt(doc, branch)!.point;
  assert.deepEqual([choice.turn, choice.reply], ['turn-2', 'second']);
  assert.equal(branchAt(doc, doc.getElementById('fake')), null);
  assert.equal(matchingReply(second.closest('section')!, choice), second);
  assert.equal(matchingReply(second.closest('section')!, { ...choice, reply: 'missing' }), null);
  let clicks = 0;
  branch.addEventListener('click', () => clicks++);
  nextBranchAction(second)!.run();
  assert.equal(clicks, 1);
  branch.setAttribute('aria-disabled', 'true');
  assert.equal(nextBranchAction(second), null);
});
