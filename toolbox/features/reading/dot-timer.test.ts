import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Window as Browser } from 'happy-dom';
import type { FeatureContext } from '../../core/feature.ts';
import { DotTimer } from './dot-timer.ts';

function room(t: TestContext) {
  const browser = new Browser({ url: 'https://chatgpt.com/dots/a~b' });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  const doc = win.document;
  doc.body.innerHTML = '<main data-app-shell-active-page="true"><div id="list"></div></main>';
  const list = doc.querySelector('#list')!;
  const cleanups: (() => void)[] = [];
  const timer = new DotTimer({
    win,
    doc,
    onCleanup: (run: () => void) => cleanups.push(run),
  } as unknown as FeatureContext);
  const add = (id: string, own = false) => {
    list.insertAdjacentHTML(
      'beforeend',
      `<article class="message-row${own ? ' self' : ''}" data-message-id="${id}"${own ? '' : ' data-dot-message="true"'}>
        <div class="message-surface"></div></article>`,
    );
    return list.lastElementChild as HTMLElement;
  };
  const send = (id: string, at: number) => {
    timer.submitted(at);
    const own = add(id, true);
    timer.scan(at + 80);
    return own;
  };
  const react = (message: HTMLElement, emoji: string, mine = false) =>
    message.insertAdjacentHTML(
      'beforeend',
      `<button class="message-reaction" data-emoji="${emoji}" aria-pressed="${mine}"></button>`,
    );
  /** 每条消息旁边写的用时，没写的是 null。 */
  const times = () =>
    [...doc.querySelectorAll('.message-surface')].map((el) => el.getAttribute('data-cgt-dot-time'));
  return {
    doc,
    list,
    timer,
    add,
    send,
    react,
    times,
    stop: () => cleanups.forEach((run) => run()),
  };
}

test('Dot 分几条回，用时写在各自的气泡上，都从点发送算起', (t) => {
  const { timer, add, send, times, stop } = room(t);
  add('old');
  timer.scan(0);
  const own = send('temporary', 1000);
  own.dataset.messageId = 'official';
  add('r1');
  timer.scan(4900);
  add('r2').querySelector('.message-surface')!.removeAttribute('data-cgt-dot-time');
  timer.scan(9100);
  timer.scan(60_000);
  assert.deepEqual(times(), [null, null, '3.9s', '8.1s'], '写上以后不再变化，旧消息不写');
  own.nextElementSibling!.innerHTML = '<div class="message-surface"></div>';
  timer.scan(61_000);
  assert.deepEqual(times(), [null, null, '3.9s', '8.1s'], '官网重画气泡后补回原来的数字');
  stop();
  assert.deepEqual(times(), [null, null, null, null]);
});

test('只点表情时写在自己那条上，自己点的不算', (t) => {
  const { timer, send, react, times } = room(t);
  const own = send('a', 0);
  react(own, '❤️', true);
  timer.scan(1000);
  assert.deepEqual(times(), [null]);
  react(own, '👀');
  timer.scan(3200);
  assert.deepEqual(times(), ['👀 3.2s']);
});

test('再发一条就从新的一条算，按了回车但没发出去不影响', (t) => {
  const { timer, add, send, times } = room(t);
  send('a', 0);
  timer.submitted(3000);
  add('r1');
  timer.scan(4200);
  send('b', 10_000);
  add('r2');
  timer.scan(13_200);
  assert.deepEqual(times(), [null, '4.2s', null, '3.2s']);
});

test('不留历史：离开页面就丢掉，很久以后主动发来的也不写', (t) => {
  const { list, timer, add, send, times } = room(t);
  send('a', 0);
  list.replaceChildren();
  timer.scan(2000);
  add('a', true);
  add('r1');
  timer.scan(5000);
  assert.deepEqual(times(), [null, null]);
  send('b', 10_000);
  add('idea');
  timer.scan(9_000_000);
  assert.deepEqual(times(), [null, null, null, null]);
});
