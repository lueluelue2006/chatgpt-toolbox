import { watchScrollTo } from '../../site/scroll-calls.ts';

/** 官网刚把正文挪走，等它这段脚本跑完、画面还没画出来时就扶正，读者看不到跳动。 */
export class BeforePaint {
  private readonly win: Window & typeof globalThis;
  private readonly displaced: (top: number) => boolean;
  private readonly correct: () => void;
  private host: HTMLElement | null = null;
  private unwatch: (() => void) | null = null;
  private busy = false;

  /** displaced 回答官网滚到 top 后需不需要扶正。每次滚动都会问，不要在里面量尺寸。 */
  constructor(
    win: Window & typeof globalThis,
    displaced: (top: number) => boolean,
    correct: () => void,
  ) {
    this.win = win;
    this.displaced = displaced;
    this.correct = correct;
  }

  bind(host: HTMLElement | null): void {
    if (host === this.host) return;
    this.unwatch?.();
    this.host = host;
    this.unwatch = host && watchScrollTo(host, this.moved);
  }

  /** 锁自己扶正时也用 scrollTo，包在这里就不会被当成官网的滚动。 */
  own<T>(move: () => T): T {
    this.busy = true;
    try {
      return move();
    } finally {
      this.busy = false;
    }
  }

  private moved = (top: number) => {
    if (this.busy || !this.displaced(top)) return;
    this.busy = true;
    this.win.queueMicrotask(() => {
      this.busy = false;
      if (this.host) this.correct();
    });
  };
}
