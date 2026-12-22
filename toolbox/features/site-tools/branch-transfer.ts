import { tr } from '../../core/i18n.ts';
import { machineId } from '../../site/turn-metadata.ts';
import type { BranchPoint } from '../../site/tools/branch-menu.ts';

const prefix = 'chatgpt-toolbox:open-branch:';
const lifetime = 90_000;
const tokenPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/iu;

/** 官网生成的 local-chatgpt 对话属于创建它的页面。只有可在另一标签重新打开的来源才可用于接力。 */
export function durableConversation(path: string): boolean {
  return /^\/(?:g\/[\w-]+\/)?c\/[\w-]+\/?$/u.test(path);
}

function prune(store: Storage, now: number): void {
  for (let i = store.length - 1; i >= 0; i--) {
    const key = store.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const record = JSON.parse(store.getItem(key) ?? 'null');
      if (!Number.isFinite(record?.expires) || record.expires <= now) store.removeItem(key);
    } catch {
      // 只清理本功能自己产生且已无法读取的短期记录。
      store.removeItem(key);
    }
  }
}

export function prepareBranch(win: Window & typeof globalThis, point: BranchPoint) {
  const path = win.location.pathname;
  if (!durableConversation(path)) throw new Error(tr('这段对话还没有可以在新标签打开的来源地址。'));
  const store = win.localStorage;
  const now = Date.now();
  prune(store, now);
  const token = win.crypto.randomUUID();
  const key = prefix + token;
  const url = new URL(path, win.location.origin);
  const dev = win.sessionStorage.getItem('cgt-dev') === '1';
  url.hash = (dev ? 'cgt-dev&' : '') + 'cgt-fork=' + token;
  // 片段不会随请求发送给官网，短期记录只含定位，不复制正文、草稿或附件。
  store.setItem(key, JSON.stringify({ path, point, expires: now + lifetime }));
  const timer = win.setTimeout(() => store.removeItem(key), lifetime);
  return {
    url,
    discard: () => {
      win.clearTimeout(timer);
      store.removeItem(key);
    },
  };
}

export async function takeBranch(win: Window & typeof globalThis): Promise<BranchPoint | null> {
  const hash = win.location.hash;
  const params = new URLSearchParams(hash.slice(1));
  const token = params.get('cgt-fork');
  const path = win.location.pathname;
  if (!token || !tokenPattern.test(token) || !durableConversation(path)) return null;
  const key = prefix + token;
  const claim = () => {
    const store = win.localStorage;
    const raw = store.getItem(key);
    if (!raw) return null;
    let saved;
    try {
      saved = JSON.parse(raw);
    } catch {
      store.removeItem(key);
      return null;
    }
    if (saved?.path !== path) return null;
    store.removeItem(key);
    const p = saved.point as BranchPoint | undefined;
    if (
      !Number.isFinite(saved.expires) ||
      saved.expires < Date.now() ||
      !p ||
      !machineId(p.turn) ||
      (p.reply !== null && !machineId(p.reply)) ||
      !Number.isFinite(p.fraction) ||
      p.fraction < 0 ||
      p.fraction > 1
    )
      return null;
    return p;
  };
  // 复制或刷新正在打开的标签也只能领取一次，旧页面后退到此网址不会再创建分支。
  const point = win.navigator.locks ? await win.navigator.locks.request(key, claim) : claim();
  if (win.location.pathname === path && win.location.hash === hash) {
    const url = new URL(win.location.href);
    params.delete('cgt-fork');
    url.hash = params.size === 1 && params.has('cgt-dev') ? 'cgt-dev' : params.toString();
    win.history.replaceState(win.history.state, '', url);
  }
  return point;
}
