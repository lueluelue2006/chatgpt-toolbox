import type { Feature } from './core/feature.ts';
import { startToolbox } from './core/start.ts';
import imageDrop, { startImageSource } from './features/image-drop/index.ts';
import images from './features/images/index.ts';
import input from './features/input/index.ts';
import models from './features/models/index.ts';
import navigatorFeature from './features/navigator/index.ts';
import reading from './features/reading/index.ts';
import sending from './features/sending/index.ts';
import siteTools from './features/site-tools/index.ts';
import { startYouTubeWheel } from './site/youtube-wheel.ts';
import { clearRetiredData } from './storage/retired.ts';

declare const __TOOLBOX_DEV__: boolean;
declare const __TOOLBOX_VERSION__: string;
declare const unsafeWindow: Window & typeof globalThis;

declare global {
  interface Window {
    __chatgptToolbox?: ReturnType<typeof startToolbox>;
    __chatgptToolboxImageSource?: string;
  }
}

// 顺序只决定设置页展示顺序。功能彼此通过官网适配器观察同一轮次，各自可以独立关闭。
const groups: readonly (Feature | readonly Feature[])[] = [
  models,
  sending,
  input,
  imageDrop,
  reading,
  images,
  navigatorFeature,
  siteTools,
];
const features = groups.flatMap((group) => ('id' in group ? [group] : group));

function isDevelopmentTab(win: Window): boolean {
  // 站内导航会丢掉 hash。一旦主动打开开发标签，标记保留至关闭该标签。
  if (new URLSearchParams(win.location.hash.slice(1)).has('cgt-dev'))
    win.sessionStorage.setItem('cgt-dev', '1');
  return win.sessionStorage.getItem('cgt-dev') === '1';
}

function boot(win: Window & typeof globalThis) {
  if (win.top !== win) {
    startYouTubeWheel(win);
    return;
  }
  if (win.location.hostname !== 'chatgpt.com' && win.location.hostname !== 'x.com') return;
  if (isDevelopmentTab(win) !== __TOOLBOX_DEV__) return;
  if (win.location.hostname === 'x.com') {
    // X 只标注本次拖动的公开图片。ChatGPT 的面板、存储及发送观察器只在目标网站启动。
    if (win.__chatgptToolboxImageSource === __TOOLBOX_VERSION__) return;
    const stop = startImageSource(win);
    win.__chatgptToolboxImageSource = __TOOLBOX_VERSION__;
    win.addEventListener('pagehide', (event) => {
      if (!event.persisted) stop();
    });
    return;
  }
  if (
    win.location.hostname !== 'chatgpt.com' ||
    win.__chatgptToolbox?.version === __TOOLBOX_VERSION__
  )
    return;
  win.__chatgptToolbox = startToolbox(win, features);
  clearRetiredData(win, (error) => console.warn('[ChatGPT 工具箱] 清理旧版数据失败', error));
}

// 在油猴里，unsafeWindow 指向网页自己的窗口。发送观察器要在这个窗口上监听官网使用的 fetch。
boot(typeof unsafeWindow === 'undefined' ? window : unsafeWindow);
