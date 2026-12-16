/** 官网在根元素发布当前用户与账户的技术范围。两者都齐全才显示持久化资料。 */
const USER = 'data-theme-user-id';
const ACCOUNT = 'data-theme-account-id';

function identity(doc: Document): readonly [string, string] | null {
  const user = doc.documentElement?.getAttribute(USER)?.trim();
  const account = doc.documentElement?.getAttribute(ACCOUNT)?.trim();
  const valid = (value: string | undefined): value is string =>
    !!value && !/^(?:null|undefined|anonymous|guest|unknown)$/i.test(value);
  return valid(user) && valid(account) ? [user, account] : null;
}

export async function deriveScopeId(
  crypto: Crypto,
  user: string,
  account: string,
): Promise<string> {
  // 使用 JSON 数组保留字段边界，带命名空间保证这个摘要只用作工具箱本地记录的键。
  const source = new TextEncoder().encode(
    JSON.stringify(['chatgpt-toolbox/account/v1', user, account]),
  );
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', source));
  return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** 工具箱自有的匿名范围，同一人切换工作区也会改变。身份未就绪时返回 null。 */
export async function readActiveScope(doc: Document): Promise<string | null> {
  const before = identity(doc);
  const win = doc.defaultView;
  if (!before || !win) return null;
  const id = await deriveScopeId(win.crypto, before[0], before[1]);
  // 摘要是异步的。工作区变动期间返回未识别，让功能等下一次稳定身份再显示数据。
  const current = identity(doc);
  return current?.[0] === before[0] && current[1] === before[1] ? id : null;
}

/** 发送快捷键和异步操作需要同步核对身份。外部只拿到相等判断，接触不到官网标识。 */
export function captureActiveIdentity(doc: Document): (() => boolean) | null {
  const first = identity(doc);
  if (!first) return null;
  return () => {
    const now = identity(doc);
    return now?.[0] === first[0] && now[1] === first[1];
  };
}

export function watchActiveScope(doc: Document, onChange: () => void): () => void {
  const win = doc.defaultView;
  if (!win) return () => undefined;
  const observer = new win.MutationObserver(onChange);
  observer.observe(doc.documentElement, { attributes: true, attributeFilter: [USER, ACCOUNT] });
  return () => observer.disconnect();
}
