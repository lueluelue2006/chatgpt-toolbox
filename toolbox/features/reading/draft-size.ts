import { inputSurface } from '../../site/input/controls.ts';

/**
 * 留意输入框变高或变矮。草稿换行、发送后清空、添加附件都会这样，是读者自己造成的。
 * 读者停在底部时，官网会顺势挪动正文，免得输入框盖住最后几行。阅读锁要是照旧把正文拉回来，
 * 两边就会逐帧互拉，画面抖动，发送后新问题也会停在错误的高度。
 */
export class DraftSize {
  private readonly doc: Document;
  private readonly observer: ResizeObserver;
  private input: Element | null = null;
  private height: number | null = null;

  constructor(doc: Document, changed: (shrank: boolean) => void) {
    this.doc = doc;
    this.observer = new doc.defaultView!.ResizeObserver((entries) => {
      const height = entries.at(-1)!.contentRect.height;
      const before = this.height;
      this.height = height;
      // 开始观察时浏览器会先报告一次当前高度，那不是变化。
      if (before !== null && Math.abs(height - before) >= 1) changed(height < before);
    });
  }

  /** 每次检查都会调用。输入框还是原来那个就什么也不查。 */
  follow(page: Element): void {
    if (this.input?.isConnected && page.contains(this.input)) return;
    this.observer.disconnect();
    this.height = null;
    this.input = inputSurface(this.doc);
    if (this.input) this.observer.observe(this.input);
  }

  stop(): void {
    this.observer.disconnect();
    this.input = null;
  }
}
