import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';
import { activeDotProfile, dotIsBusy } from './dots.ts';
import { replyMenuTurn, wholeMessageCopy } from './messages.ts';

test('菜单归属于打开它的那条回复，代码块复制继续走官网', async () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    doc.body.innerHTML =
      '<section data-turn-key="one"><div data-markdown-text-style="assistant-message"><pre><button aria-label="Copy">Copy</button></pre></div><button id="a1" aria-label="More actions"></button></section><section data-turn-key="two"><button id="a2" aria-label="More actions"></button></section><div role="menu" aria-labelledby="a2" data-radix-menu-content><div role="menuitem">Retry</div></div>';
    const menu = doc.querySelector<HTMLElement>('[role="menu"]')!;
    const turn = replyMenuTurn(menu)!;
    assert.equal(turn.getAttribute('data-turn-key'), 'two');
    assert.equal(wholeMessageCopy(doc.querySelector('pre button')), false);
  } finally {
    await win.happyDOM.close();
  }
});

test('名叫 Working 的 Dot 不会被当作运行状态', async () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const button = doc.createElement('button');
    button.innerHTML = '<span>Working</span>';
    assert.equal(dotIsBusy(button), false);
    button.innerHTML = '<span>测试 Dot</span><span>Thinking…</span>';
    assert.equal(dotIsBusy(button), true);
  } finally {
    await win.happyDOM.close();
  }
});

test('官网现在的头像按钮没有 aria-haspopup，也要认得出来', async () => {
  const win = new Window({ url: 'https://chatgpt.com/dots/a~b' });
  try {
    const doc = win.document as unknown as Document;
    doc.body.innerHTML =
      '<main data-app-shell-active-page="true"><button data-orbit-profile-trigger aria-expanded="false"></button></main>';
    assert.equal(activeDotProfile(doc), doc.querySelector('button'));
  } finally {
    await win.happyDOM.close();
  }
});
