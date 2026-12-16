// 油猴接口集中在这里。真实安装使用同步 GM 存储，开发页单独载入时使用同源浏览器存储。
type MenuId = number | string;
type Changed = (key: string, before: unknown, after: unknown, remote: boolean) => void;
declare function GM_getValue(key: string): unknown;
declare function GM_setValue(key: string, value: unknown): void;
declare function GM_listValues(): string[];
declare function GM_deleteValue(key: string): void;
declare function GM_addValueChangeListener(key: string, cb: Changed): number;
declare function GM_removeValueChangeListener(id: number): void;
declare function GM_registerMenuCommand(label: string, callback: () => void): MenuId;
declare function GM_unregisterMenuCommand(id: MenuId): void;
declare function GM_openInTab(
  url: string,
  options: { active: boolean; insert: boolean; setParent: boolean },
): unknown;

/** 分支要在同一浏览器窗口里打开一个活动标签；关闭后 Chrome 可以回到来源标签。 */
export function openChildTab(win: Window, url: URL): void {
  if (url.origin !== win.location.origin || url.protocol !== 'https:')
    throw new Error('分支地址不属于当前站点');
  if (typeof GM_openInTab === 'function') {
    GM_openInTab(url.href, { active: true, insert: true, setParent: true });
    return;
  }
  const child = win.open('about:blank', '_blank');
  if (!child) throw new Error('浏览器未能打开新标签');
  child.opener = null;
  child.location.replace(url.href);
}

export interface SettingStorage {
  read(key: string): unknown;
  write(key: string, value: unknown): void;
  /** 本页写入的通知由 set 同步分发，这里只接其他标签页的变化。 */
  observe(key: string, change: () => void): () => void;
}

export function openStorage(win: Window): SettingStorage {
  if (typeof GM_getValue === 'function' && typeof GM_setValue === 'function') {
    return {
      read: (key) => GM_getValue(key),
      write: (key, value) => GM_setValue(key, value),
      observe(key, change) {
        const id = GM_addValueChangeListener(key, (_key, _before, _after, remote) => {
          if (remote) change();
        });
        return () => GM_removeValueChangeListener(id);
      },
    };
  }
  // 插件系统会隔离不同脚本的 GM 存储；直接从开发页运行时用前缀实现相同的隔离。
  const name = (key: string) => 'chatgpt-toolbox:settings:' + key;
  const storage = win.localStorage;
  return {
    read(key) {
      const raw = storage.getItem(name(key));
      return raw === null ? undefined : (JSON.parse(raw) as unknown);
    },
    write(key, value) {
      const raw = JSON.stringify(value);
      if (raw === undefined) throw new TypeError('设置值不能保存为 JSON');
      storage.setItem(name(key), raw);
    },
    observe(key, change) {
      const onChange = (event: StorageEvent) => {
        if (event.storageArea === storage && (event.key === name(key) || event.key === null))
          change();
      };
      win.addEventListener('storage', onChange);
      return () => win.removeEventListener('storage', onChange);
    },
  };
}

/** 清理已去掉的功能留在油猴里的数据。由调用方给出精确的键名范围。 */
export function deleteStored(belongs: (key: string) => boolean): void {
  if (typeof GM_listValues !== 'function' || typeof GM_deleteValue !== 'function') return;
  for (const key of GM_listValues()) if (belongs(key)) GM_deleteValue(key);
}

export function addMenu(label: string, onClick: () => void): () => void {
  if (typeof GM_registerMenuCommand !== 'function') return () => undefined;
  const id = GM_registerMenuCommand(label, onClick);
  return () => GM_unregisterMenuCommand(id);
}

interface ImageResponse {
  status: number;
  finalUrl?: string;
  response: Blob | null;
}
interface ImageRequest {
  abort(): void;
}
declare function GM_xmlhttpRequest(options: {
  method: 'GET';
  url: string;
  anonymous: true;
  redirect: 'error';
  responseType: 'blob';
  timeout: number;
  onload(response: ImageResponse): void;
  onerror(): void;
  ontimeout(): void;
  onabort(): void;
}): ImageRequest;

function publicImageUrl(raw: string): URL {
  const url = new URL(raw);
  if (
    url.protocol !== 'https:' ||
    url.host !== 'pbs.twimg.com' ||
    url.username ||
    url.password ||
    !/^\/media\/[^/]+$/.test(url.pathname)
  ) {
    throw new Error('请直接拖入 X 的公开图片');
  }
  url.hash = '';
  return url;
}

/** X 拖来的公开图片通过单域名授权读取。请求不带凭据、拒绝重定向，功能关闭就取消在途下载。 */
export function readPublicXImage(raw: string, signal: AbortSignal): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = publicImageUrl(raw);
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    if (typeof GM_xmlhttpRequest !== 'function') {
      reject(new Error('油猴尚未提供 X 图片读取权限'));
      return;
    }
    let request: ImageRequest | undefined;
    const abort = () => {
      request?.abort();
      reject(signal.reason ?? new DOMException('已取消读取图片', 'AbortError'));
    };
    const finish = () => signal.removeEventListener('abort', abort);
    signal.addEventListener('abort', abort, { once: true });
    try {
      request = GM_xmlhttpRequest({
        method: 'GET',
        url: url.href,
        responseType: 'blob',
        anonymous: true,
        redirect: 'error',
        timeout: 30000,
        onload(result) {
          finish();
          try {
            if (result.finalUrl && publicImageUrl(result.finalUrl).href !== url.href) {
              throw new Error('图片地址发生重定向');
            }
            if (
              result.status < 200 ||
              result.status >= 300 ||
              !result.response?.type.startsWith('image/')
            ) {
              throw new Error('图片服务器没有返回可用图片');
            }
            resolve(result.response);
          } catch (error) {
            reject(error);
          }
        },
        onerror() {
          finish();
          reject(new Error('无法读取 X 的公开图片'));
        },
        ontimeout() {
          finish();
          reject(new Error('读取 X 图片超时'));
        },
        onabort() {
          finish();
          reject(signal.reason ?? new DOMException('已取消读取图片', 'AbortError'));
        },
      });
    } catch (error) {
      finish();
      reject(error);
    }
  });
}
