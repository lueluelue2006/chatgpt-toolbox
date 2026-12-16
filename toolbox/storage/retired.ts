import { deleteStored } from '../core/gm.ts';

/**
 * 清理已去掉的功能留下的数据，只认下面列出的名字，正在用的图钉和设置不在其中。
 *
 * 用量统计在 5.0 去掉，用户要求连历史一起清：3.9 和 4.x 各一个浏览器数据库，以及 4.x 的备份。
 * 备份通常在油猴存储里，直接在网页里运行过的旧版会写进 localStorage。
 */
const USAGE_DATABASES = ['cge-model-usage-v1', 'gptweb-usage-ledger-v1'];
const BACKUPS = 'usage:backup:';
/** 以前估算生图进度用的本地样本。官网自己显示百分比以后不再需要。 */
const IMAGE_SAMPLES = 'reading.generated-image-durations';
/** 4.x 写在网页 localStorage 里的键，按开头匹配：用量备份、新标签档位、旧按键快照、旧账号关联、已发草稿。 */
const PAGE_LEFTOVERS = [
  'settings:' + BACKUPS,
  'chat-startup:',
  'observed-send-keys:v1',
  'storage-binding:',
  'sent-home-draft:',
].map((name) => 'chatgpt-toolbox:' + name);

/** 3.9 的图钉库。5.0 不读它，里面最新的一条也满 30 天后整库删除，和图钉的保留期一致。 */
const OLD_PINS = 'cge-data';
const OLD_PINS_KEPT = 30 * 24 * 60 * 60 * 1000;

function removeDatabase(factory: IDBFactory, name: string): Promise<void> {
  return new Promise((resolve) => {
    const request = factory.deleteDatabase(name);
    // 仍开着旧版的标签页会占用数据库。旧版收到通知会自行关闭连接，删除随后完成。
    request.onsuccess = request.onerror = () => resolve();
  });
}

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('无法读取旧图钉库'));
  });
}

/** 一条记录里最近的时间。旧版用 createdAt、updatedAt 和 deletedAt，都是毫秒。 */
export function lastTouched(records: readonly unknown[]): number {
  let latest = 0;
  for (const record of records) {
    if (!record || typeof record !== 'object') continue;
    const { createdAt, updatedAt, deletedAt } = record as Record<string, unknown>;
    for (const time of [createdAt, updatedAt, deletedAt])
      if (typeof time === 'number' && time > latest) latest = time;
  }
  return latest;
}

async function oldPinsExpired(factory: IDBFactory, now: number): Promise<boolean> {
  const db = await done(factory.open(OLD_PINS));
  try {
    const stores = Array.from(db.objectStoreNames).filter((name) => name !== 'meta');
    if (!stores.length) return true;
    const tx = db.transaction(stores, 'readonly');
    const tables = await Promise.all(stores.map((name) => done(tx.objectStore(name).getAll())));
    return now - lastTouched(tables.flat()) >= OLD_PINS_KEPT;
  } finally {
    db.close();
  }
}

/** 每次启动在空闲时检查一次，没有残留就什么也不做。旧版标签页重新建出的空库也能清掉。 */
export function clearRetiredData(win: Window, failed: (error: unknown) => void): void {
  const run = async () => {
    deleteStored((key) => key.startsWith(BACKUPS) || key.endsWith(IMAGE_SAMPLES));
    const page = win.localStorage;
    for (const key of Object.keys(page))
      if (PAGE_LEFTOVERS.some((start) => key.startsWith(start))) page.removeItem(key);
    const { indexedDB: factory } = win;
    const found = (await factory.databases()).map(({ name }) => name);
    const gone = USAGE_DATABASES.filter((name) => found.includes(name));
    if (found.includes(OLD_PINS) && (await oldPinsExpired(factory, Date.now())))
      gone.push(OLD_PINS);
    await Promise.all(gone.map((name) => removeDatabase(factory, name)));
  };
  const start = () => void run().catch(failed);
  if (typeof win.requestIdleCallback === 'function')
    win.requestIdleCallback(start, { timeout: 10_000 });
  else win.setTimeout(start, 3000);
}
