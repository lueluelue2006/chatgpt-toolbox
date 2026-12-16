import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import {
  isLockNowButton,
  openLockedComposer,
  verifiedLockedProjectPath,
} from './locked-new-chat.ts';
import { hasLockedPinDialog, isLockedSidebarRow } from '../tools/locked-sidebar.ts';

test('新建聊天跟随加锁项目的原生入口，已有项目草稿及一般聊天各自保留', async (t) => {
  const project = '/g/g-p-' + 'a'.repeat(32);
  const browser = new Browser({
    url: 'https://chatgpt.com' + project + '-locked-chats/c/local-chatgpt%3Aabc',
  });
  t.after(() => browser.happyDOM.close());
  const doc = browser.document as unknown as Document;
  const win = browser as unknown as Window & typeof globalThis;
  const routed: string[] = [];
  win.addEventListener('popstate', () => routed.push(win.location.pathname));
  win.history.replaceState({ usr: null, key: 'now', idx: 3 }, '');
  const chat = win.location.pathname;
  assert.equal(openLockedComposer(doc), true);
  assert.deepEqual(routed, [project + '/project'], '官网路由收到站内换页，网页没有重新加载');
  assert.equal((win.history.state as { idx: number }).idx, 4);
  browser.happyDOM.setURL('https://chatgpt.com' + chat);
  const pin = doc.createElement('input');
  pin.type = 'password';
  doc.body.append(pin);
  assert.equal(openLockedComposer(doc), true);
  assert.equal(doc.activeElement, pin);
  assert.equal(routed.length, 1, '正在输入 PIN 时不换页');

  browser.happyDOM.setURL('https://chatgpt.com' + project + '/project');
  doc.body.innerHTML =
    '<button aria-label="Lock now"></button><form data-composer-placement="project"><div data-composer-markdown contenteditable="true" tabindex="0">未发送的草稿</div></form>';
  assert.equal(openLockedComposer(doc), true);
  assert.equal(doc.activeElement?.textContent, '未发送的草稿');
  doc.querySelector('button')!.setAttribute('aria-label', 'Project actions');
  assert.equal(openLockedComposer(doc), false);
  browser.happyDOM.setURL('https://chatgpt.com/c/ordinary');
  assert.equal(openLockedComposer(doc), false);
});

test('只有官网专用侧栏行和确认过的同源项目能触发 PIN 入口，保留同名项目与操作菜单', async (t) => {
  const path = '/g/g-p-' + 'b'.repeat(32);
  const browser = new Browser({ url: 'https://chatgpt.com' + path + '-locked-chats/c/one' });
  t.after(() => browser.happyDOM.close());
  const doc = browser.document as unknown as Document;
  doc.body.innerHTML =
    '<div role="button" data-sidebar-cycle-item><span>Locked chats</span><button>Locked chats actions</button></div>';
  const row = doc.querySelector('[role=button]')!;
  const label = row.querySelector('span')!;
  const key = '__reactFiber$test';
  Object.assign(row, { [key]: { return: { key: 'ordinary-project' } } });
  assert.equal(isLockedSidebarRow(doc, label), false);
  Object.assign(row, { [key]: { return: { key: 'locked-chats' } } });
  assert.equal(isLockedSidebarRow(doc, label), true);
  assert.equal(isLockedSidebarRow(doc, row.querySelector('button')), false);
  assert.equal(verifiedLockedProjectPath(doc), null, '聊天页不能证明项目仍处于加锁管理');
  browser.happyDOM.setURL('https://chatgpt.com' + path + '/project');
  doc.body.innerHTML =
    '<div role="dialog"><form><input type="password" maxlength="4"></form></div>';
  assert.equal(hasLockedPinDialog(doc), true);
  assert.equal(verifiedLockedProjectPath(doc), null);
  doc.body.innerHTML = '<button aria-label="Lock now"><span></span></button>';
  assert.equal(isLockNowButton(doc, doc.querySelector('span')), true);
  assert.equal(verifiedLockedProjectPath(doc), path + '/project');
});
