import { tr } from '../../core/i18n.ts';
import type { Feature } from '../../core/feature.ts';
import { REPLY_BAR_MORE, replySentAt } from '../../site/tools/reply-bar.ts';
import { onElements, style } from './observe.ts';
import css from './reply-bar.css';

const ATTRIBUTE = 'data-cgt-reply-time';
/** 刚结束的生图回复，按钮先出现，时间稍后才写进组件，页面上没有别的变化可以监听。 */
const RETRIES = 10;

const dayOf = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** 与官网“…”菜单同样的写法：Today, 5:07 AM；更早的显示日期，跨年时加上年份。 */
export function replyTimeLabel(at: number, now: number, lang: string): string {
  const time = new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' }).format(at);
  const days = Math.round((dayOf(at) - dayOf(now)) / 86_400_000);
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  const day =
    days === 0 || days === -1
      ? new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(days, 'day')
      : new Intl.DateTimeFormat(lang, {
          month: 'short',
          day: 'numeric',
          ...(sameYear ? {} : { year: 'numeric' }),
        }).format(at);
  return day.charAt(0).toLocaleUpperCase(lang) + day.slice(1) + ', ' + time;
}

const replyBar: Feature = {
  id: 'reply-bar',
  name: tr('精简回复操作栏'),
  description: tr('回复下面只留复制和“…”，并直接显示回复时间。'),
  start(ctx) {
    const { doc, signal } = ctx;
    style(ctx, css);
    let labelledOn = dayOf(Date.now());
    const label = (more: Element, retries = RETRIES) => {
      const at = replySentAt(more);
      const bar = more.parentElement;
      if (!bar) return;
      if (at === null) {
        bar.removeAttribute(ATTRIBUTE);
        if (retries && !signal.aborted) ctx.win.setTimeout(() => label(more, retries - 1), 500);
      } else
        bar.setAttribute(
          ATTRIBUTE,
          replyTimeLabel(at, Date.now(), doc.documentElement.lang || 'en-US'),
        );
    };
    onElements(ctx, REPLY_BAR_MORE, (more) => label(more));
    // 页面放到第二天再看时，Today 要变成 Yesterday。
    doc.addEventListener(
      'visibilitychange',
      () => {
        const today = dayOf(Date.now());
        if (doc.hidden || today === labelledOn) return;
        labelledOn = today;
        for (const more of doc.querySelectorAll(REPLY_BAR_MORE)) label(more);
      },
      { signal },
    );
    ctx.onCleanup(() => {
      for (const bar of doc.querySelectorAll(`[${ATTRIBUTE}]`)) bar.removeAttribute(ATTRIBUTE);
    });
  },
};
export default replyBar;
