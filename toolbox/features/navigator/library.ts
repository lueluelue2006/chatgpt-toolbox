import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { readActiveScope } from '../../storage/account.ts';
import type { Pin } from './records.ts';
import { PinStore, type PinChange } from './storage.ts';

/** 当前账号的图钉。网站切账号时旧库立即脱离界面，晚到的异步查询结果会被丢弃。 */
export class Library {
  pins: Pin[] = [];
  available = false;
  private ctx: FeatureContext;
  private refresh: () => void;
  private generation = 0;
  private readNumber = 0;
  private current: { id: string; store: PinStore } | null = null;
  private loading: Promise<void> | null = null;

  constructor(ctx: FeatureContext, refresh: () => void) {
    this.ctx = ctx;
    this.refresh = refresh;
  }

  reset(): void {
    this.generation++;
    this.current?.store.close();
    this.current = null;
    this.loading = null;
    this.pins = [];
    this.available = false;
    this.refresh();
  }

  ensure(): Promise<void> {
    if (this.ctx.signal.aborted) return Promise.resolve();
    if (this.loading) return this.loading;
    const generation = this.generation;
    this.loading = this.connect(generation).catch(() => {
      if (generation !== this.generation || this.ctx.signal.aborted) return;
      this.current?.store.close();
      this.current = null;
      this.ctx.diagnose(
        'navigator.storage',
        false,
        tr('无法打开此账号的图钉。可在工具箱诊断中重新打开导航重试。'),
      );
      this.loading = null;
    });
    return this.loading;
  }

  private async connect(generation: number): Promise<void> {
    const scope = await readActiveScope(this.ctx.doc);
    if (generation !== this.generation || this.ctx.signal.aborted) return;
    if (!scope) {
      this.ctx.diagnose('navigator.storage', null, tr('尚未确认官网账号，目前可使用本页目录。'));
      this.loading = null;
      return;
    }
    const store = new PinStore(this.ctx.win, scope, () => void this.reload());
    this.current = { id: scope, store };
    await store.purge(Date.now());
    await this.reload();
  }

  async reload(): Promise<void> {
    const current = this.current;
    if (!current) return;
    const ticket = ++this.readNumber;
    const stale = () => this.current !== current || this.ctx.signal.aborted;
    try {
      const pins = await current.store.read(Date.now());
      if (stale() || ticket !== this.readNumber) return;
      this.pins = pins;
      this.available = true;
      this.ctx.diagnose('navigator.storage', true, tr('当前账号的图钉可读。'));
    } catch {
      if (stale()) return;
      this.pins = [];
      this.available = false;
      this.ctx.diagnose('navigator.storage', false, tr('当前账号的图钉读取失败。'));
    }
    this.refresh();
  }

  /** 每次用户写入前再次确认账号，窗口尚未收到切换事件时也不会写入上一个用户的库。 */
  async edit(change: (pins: readonly Pin[]) => PinChange | null): Promise<boolean> {
    const started = this.generation;
    await this.ensure();
    const current = this.current;
    const verified = await readActiveScope(this.ctx.doc).catch(() => null);
    if (
      this.generation !== started ||
      !current ||
      current !== this.current ||
      current.id !== verified ||
      this.ctx.signal.aborted
    ) {
      this.ctx.notify(tr('请先等待官网确认当前账号，再保存图钉。'));
      return false;
    }
    try {
      await current.store.change(change, Date.now());
      return true;
    } catch {
      if (!this.ctx.signal.aborted) this.ctx.notify(tr('此项未能保存，原有图钉保持可用。'));
      return false;
    }
  }
}
