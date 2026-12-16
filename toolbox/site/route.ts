/**
 * 官网切换页面只改地址，不触发 popstate。Navigation API 会报告 pushState 和 replaceState，
 * 因此各功能不需要为了发现换页而观察整个 DOM。
 */
export function onRouteChange(win: Window, signal: AbortSignal, changed: () => void): void {
  const navigation = (win as Window & { navigation?: EventTarget }).navigation;
  if (navigation) navigation.addEventListener('currententrychange', changed, { signal });
  else win.addEventListener('popstate', changed, { signal });
}

/**
 * 在官网内部换页，不重新加载网页，已解锁的加锁项目因此不会再次要求 PIN。官网用 React Router，
 * 它在每条历史记录里写入 idx，并按 popstate 读取当前地址。认不出这个记录时退回普通跳转。
 */
export function navigateWithin(win: Window & typeof globalThis, path: string): void {
  const index = (win.history.state as { idx?: unknown } | null)?.idx;
  if (typeof index !== 'number') {
    win.location.assign(path);
    return;
  }
  const key = Math.random().toString(36).slice(2, 10);
  const state = { usr: null, key, idx: index + 1 };
  win.history.pushState(state, '', path);
  win.dispatchEvent(new win.PopStateEvent('popstate', { state }));
}
