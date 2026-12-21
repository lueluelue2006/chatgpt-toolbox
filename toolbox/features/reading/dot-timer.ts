import type { FeatureContext } from '../../core/feature.ts';
import { dotBubble, dotEmojis, dotRepliesTo } from '../../site/dot-replies.ts';
import { latestOwnMessage } from '../../site/reading-position.ts';
import { addStyle } from './appearance.ts';
import css from './dot-time.css';
import { duration } from './timer-view.ts';

const LABEL = 'data-cgt-dot-time';
/** 按下发送后这么久还没出现新消息，就当作没发出去，例如那次回车只是换行。 */
const EXPIRES = 30_000;
/** 隔了这么久才来的消息，多半是他主动来找你，不再当成回复。 */
const LATEST = 3_600_000;

/**
 * Dot 像 iMessage 一样聊天：可能分几条回，可能只点一个表情，也可能不回。
 * 所以只算从点发送到他每条消息出现用了多久，写在那条气泡旁边。
 * 不留历史：只跟着最近发出的一条，离开页面或刷新就丢掉。
 */
export class DotTimer {
  private readonly doc: Document;
  private pending: { at: number; last: ReturnType<typeof latestOwnMessage> } | null = null;
  private round: { at: number; own: HTMLElement; times: Map<string, string> } | null = null;

  constructor(ctx: FeatureContext) {
    this.doc = ctx.doc;
    addStyle(ctx, css);
    ctx.onCleanup(() => {
      for (const bubble of ctx.doc.querySelectorAll(`[${LABEL}]`)) bubble.removeAttribute(LABEL);
    });
  }

  submitted(at: number): void {
    this.pending = { at, last: latestOwnMessage(this.doc) };
  }

  /** 页面有变化时调用。没有要等的回复时立刻返回。 */
  scan(now = Date.now()): void {
    if (this.pending) this.begin(this.pending, now);
    const { round } = this;
    if (!round) return;
    if (!round.own.isConnected || now - round.at > LATEST) {
      this.round = null;
      return;
    }
    // 官网重画气泡时标记会丢，所以这一轮里记下的用时可以再写一次，数字不变。
    const time = (key: string) => {
      const known = round.times.get(key) ?? duration(now - round.at);
      round.times.set(key, known);
      return known;
    };
    const emojis = dotEmojis(round.own).map((emoji) => emoji + ' ' + time(emoji));
    if (emojis.length) label(round.own, emojis.join('  '));
    for (const reply of dotRepliesTo(round.own)) label(reply, time(reply.dataset.messageId!));
  }

  private begin({ at, last }: NonNullable<DotTimer['pending']>, now: number): void {
    const own = latestOwnMessage(this.doc);
    // 刚发出的消息先用临时编号，约一秒后换成正式编号。元素不变，不能当成又发了一条。
    const sent = own && own.element !== last?.element && own.key !== last?.key;
    if (sent) this.round = { at, own: own.element, times: new Map() };
    if (sent || now - at > EXPIRES) this.pending = null;
  }
}

function label(message: HTMLElement, text: string): void {
  const bubble = dotBubble(message);
  if (bubble && bubble.getAttribute(LABEL) !== text) bubble.setAttribute(LABEL, text);
}
