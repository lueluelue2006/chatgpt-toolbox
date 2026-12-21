const CHATGPT = 'https://chatgpt.com';
const UP = 'cgt:youtube-wheel:up';
const DOWN = 'cgt:youtube-wheel:down';
const installed = Symbol.for('chatgpt-toolbox.youtube-wheel');

export function youtubeOrigin(origin: string): boolean {
  return origin === 'https://www.youtube.com' || origin === 'https://www.youtube-nocookie.com';
}

function absoluteUrl(raw: string): URL | null {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

export function youtubeEmbed(raw: string): boolean {
  const url = absoluteUrl(raw);
  return (
    !!url &&
    youtubeOrigin(url.origin) &&
    !url.username &&
    !url.password &&
    url.pathname.startsWith('/embed/')
  );
}

export function wheelDirection(data: unknown): number {
  return data === UP ? -1 : data === DOWN ? 1 : 0;
}

type PageWindow = Window & typeof globalThis;

function consumesWheel(win: PageWindow, event: WheelEvent): boolean {
  for (const node of event.composedPath()) {
    if (!(node instanceof win.Element)) continue;
    // 进度条或菜单也能把滚轮交给外层。只为有纵向溢出的祖先检查滚动样式。
    const maximum = node.scrollHeight - node.clientHeight;
    if (maximum <= 0) continue;
    const style = win.getComputedStyle(node);
    const root = node === win.document.scrollingElement;
    if (
      !/^(?:auto|scroll|overlay)$/.test(style.overflowY) &&
      !(root && !/^(?:hidden|clip)$/.test(style.overflowY))
    )
      continue;
    if (
      (event.deltaY < 0 ? node.scrollTop > 0 : node.scrollTop < maximum - 0.5) ||
      /^(?:contain|none)$/.test(style.overscrollBehaviorY)
    )
      return true;
  }
  return false;
}

/** 只向直接嵌入播放器的 ChatGPT 父页报告方向，由浏览器决定滚动落在哪个容器。 */
export function startYouTubeWheel(win: PageWindow): void {
  if (win === win.parent || win.parent !== win.top || !youtubeEmbed(win.location.href)) return;
  const parentOrigin =
    win.location.ancestorOrigins?.[0] ?? absoluteUrl(win.document.referrer)?.origin;
  if (parentOrigin !== CHATGPT) return;
  // 同一个播放器可能同时匹配油猴的正式和开发加载器，两份脚本共用网页窗口上的标记。
  const frame: PageWindow & { [installed]?: boolean } = win;
  if (frame[installed]) return;
  frame[installed] = true;
  win.addEventListener(
    'wheel',
    (event) => {
      if (
        !event.isTrusted ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        !Number.isFinite(event.deltaY) ||
        !(Math.abs(event.deltaY) > Math.max(Math.abs(event.deltaX), Math.abs(event.deltaZ))) ||
        win.document.fullscreenElement ||
        consumesWheel(win, event)
      )
        return;
      const direction = event.deltaY < 0 ? UP : DOWN;
      // 在事件派发完成后再次核对，播放器稍后在同一窗口取消滚轮也能生效。
      win.setTimeout(() => {
        if (!event.defaultPrevented && !win.document.fullscreenElement)
          win.parent.postMessage(direction, CHATGPT);
      }, 0);
    },
    { passive: true },
  );
}
