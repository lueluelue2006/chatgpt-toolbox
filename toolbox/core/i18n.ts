import { EN } from './en.ts';

/** 能显示的文字都要在 en.ts 里有英文版，漏写会在类型检查时报错。 */
export type Phrase = keyof typeof EN;
export type Language = 'zh' | 'en';

export const LANGUAGE_KEY = 'toolbox.language';
/** 上次打开网页时的语言。脚本启动往往早于 <html> 出现，那时只能用它。 */
export const PAGE_LANGUAGE_KEY = 'toolbox.page-language';
/** 选语言的人可能看不懂当前语言，所以这几处固定双语。 */
export const LANGUAGE_CHOICES = [
  ['auto', '自动 / Auto'],
  ['zh', '中文'],
  ['en', 'English'],
] as const;
export const LANGUAGE_CHANGED = '刷新网页后生效 / Reload the page to apply';

let current: Language = 'zh';

/** 只在脚本最开始设一次。功能名称等文字在模块加载时就取好了，中途切换不会更新。 */
export function setLanguage(language: Language): void {
  current = language;
}

/** 面板里选过就用选的，否则取 pages 里第一个有值的：网页现在的语言、上次的语言、浏览器语言。 */
export function pickLanguage(saved: unknown, ...pages: readonly unknown[]): Language {
  if (saved === 'zh' || saved === 'en') return saved;
  const page = pages.find((lang) => typeof lang === 'string' && lang !== '');
  return /^zh\b/i.test(String(page)) ? 'zh' : 'en';
}

export const locale = (): string => (current === 'en' ? 'en-US' : 'zh-CN');

export function tr(text: Phrase, ...values: readonly (string | number)[]): string {
  const phrase: string = current === 'en' ? EN[text] : text;
  if (!values.length) return phrase;
  return phrase.replace(/\{(\d)\}/g, (_, index: string) => String(values[Number(index)]));
}
