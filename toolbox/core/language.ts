import { openStorage } from './gm.ts';
import { LANGUAGE_KEY, PAGE_LANGUAGE_KEY, pickLanguage, setLanguage } from './i18n.ts';

declare const unsafeWindow: Window & typeof globalThis;

/** 只有 ChatGPT 页面有界面。嵌入播放器等页面可能不允许读取存储，不去碰。 */
const win = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
if (win.location.hostname === 'chatgpt.com') {
  const { document: doc } = win;
  const storage = openStorage(win);
  // document-start 时 <html> 可能还没出现，类型里没有体现这一点。
  const pageLanguage = () => (doc.documentElement as HTMLElement | null)?.lang ?? '';
  const last = storage.read(PAGE_LANGUAGE_KEY);
  setLanguage(
    pickLanguage(storage.read(LANGUAGE_KEY), pageLanguage(), last, win.navigator.language),
  );
  const remember = () => {
    const lang = pageLanguage();
    if (lang && lang !== last) storage.write(PAGE_LANGUAGE_KEY, lang);
  };
  if (doc.readyState === 'loading')
    doc.addEventListener('DOMContentLoaded', remember, { once: true });
  else remember();
}
