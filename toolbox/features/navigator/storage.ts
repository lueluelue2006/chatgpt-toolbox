import { tr } from '../../core/i18n.ts';
import { expired, isPin, type Pin } from './records.ts';

// 改库名或表结构会让已保存的图钉读不出来。
const DATABASE = 'cgt-toolbox-navigation-v1';
const VERSION = 2;
const TABLE = 'records';
const EXPIRY = 'expiry';
const CHANNEL = 'cgt-toolbox-navigation-changed';

export interface PinChange {
  add?: Pin;
  remove?: string;
}

/** 当前账号的图钉库。每次更改都在同一读写事务内读取最新值，多标签页不会覆盖彼此的更新。 */
export class PinStore {
  private readonly win: Window & typeof globalThis;
  private readonly scope: string;
  private readonly changed: () => void;
  private opening: Promise<IDBDatabase> | null = null;
  private channel: BroadcastChannel | null = null;
  private closed = false;

  constructor(win: Window & typeof globalThis, scope: string, changed: () => void) {
    this.win = win;
    this.scope = scope;
    this.changed = changed;
    if (typeof win.BroadcastChannel === 'function') {
      this.channel = new win.BroadcastChannel(CHANNEL + '-' + scope);
      this.channel.onmessage = changed;
    }
  }

  private open(): Promise<IDBDatabase> {
    if (this.closed) return Promise.reject(new Error(tr('对话目录已关闭')));
    this.opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = this.win.indexedDB.open(DATABASE + '-' + this.scope, VERSION);
      request.onupgradeneeded = () => {
        const { result: db, transaction } = request;
        const table = db.objectStoreNames.contains(TABLE)
          ? transaction!.objectStore(TABLE)
          : db.createObjectStore(TABLE, { keyPath: 'id' });
        if (!table.indexNames.contains(EXPIRY)) table.createIndex(EXPIRY, 'expiresAt');
      };
      request.onsuccess = () => {
        const db = request.result;
        if (this.closed) {
          db.close();
          reject(new Error(tr('对话目录已关闭')));
          return;
        }
        db.onversionchange = () => {
          db.close();
          this.opening = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error ?? new Error(tr('无法打开图钉数据库')));
    }).catch((error: unknown) => {
      this.opening = null;
      throw error;
    });
    return this.opening;
  }

  /** 在一个读写事务里处理全部图钉，事务提交后才算完成。 */
  private async transact(
    work: (table: IDBObjectStore, pins: readonly Pin[]) => boolean,
  ): Promise<void> {
    const db = await this.open();
    const written = await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(TABLE, 'readwrite');
      const table = tx.objectStore(TABLE);
      const query = table.getAll();
      let touched = false;
      query.onsuccess = () => {
        try {
          touched = work(table, query.result.filter(isPin));
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.oncomplete = () => resolve(touched);
      tx.onabort = () => reject(tx.error ?? new Error(tr('保存图钉失败')));
    });
    if (!written || this.closed) return;
    this.changed();
    this.channel?.postMessage('changed');
  }

  async read(now: number): Promise<Pin[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(TABLE, 'readonly');
      const request = tx.objectStore(TABLE).getAll();
      tx.oncomplete = () =>
        resolve(request.result.filter(isPin).filter((pin) => !expired(pin, now)));
      tx.onabort = () => reject(tx.error ?? request.error ?? new Error(tr('读取图钉失败')));
    });
  }

  /** edit 根据事务内的最新图钉决定新增或移除哪一个。 */
  change(edit: (pins: readonly Pin[]) => PinChange | null, now: number): Promise<void> {
    return this.transact((table, pins) => {
      const update = edit(pins.filter((pin) => !expired(pin, now)));
      if (update?.add) table.put(update.add);
      if (update?.remove) table.delete(update.remove);
      return !!update;
    });
  }

  /** 真正删除到期图钉，每次打开页面运行一次。长期不关的标签页由 read 过滤，不会继续显示。 */
  purge(now: number): Promise<void> {
    return this.transact((table, pins) => {
      const old = pins.filter((pin) => expired(pin, now));
      for (const pin of old) table.delete(pin.id);
      return old.length > 0;
    });
  }

  close(): void {
    this.closed = true;
    this.channel?.close();
    this.channel = null;
    void this.opening?.then(
      (db) => db.close(),
      () => undefined,
    );
  }
}
