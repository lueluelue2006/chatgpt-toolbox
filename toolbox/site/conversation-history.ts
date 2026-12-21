import { activeConversation, activePage, USER_UNIT_SELECTOR, userMessageEditForm } from './page.ts';
import { machineId, object } from './turn-metadata.ts';

type Page = Window & typeof globalThis;
const PATH = /^\/backend-api\/(conversation|conversations)\/([0-9a-f-]{36})(\/messages)?$/iu;
const MESSAGE_ID = /^[a-f\d-]{36}$/iu;
const PENCIL = 'button[aria-label="Edit message" i],button[aria-label="编辑消息"]';
export interface EditParent {
  id: string;
  parent: string | null;
}
export interface HistoryRead {
  chat: string;
  frontier: string | null;
  full: boolean;
  edit: EditParent | null;
}

/** 首屏、搜索定位、完整树和翻旧页是不同接口。只把已有游标的旧页从 10 轮扩大到 20 轮。
 * 游标仍由官网推进；首屏不多取数据，浏览器报告可用内存较少时也保留原批量。 */
export function olderPage(url: URL, smallMemory: boolean): string | null {
  const match = PATH.exec(url.pathname);
  if (
    smallMemory ||
    match?.[1] !== 'conversations' ||
    !match[3] ||
    !url.searchParams.get('before') ||
    url.searchParams.get('num_turns') !== '10'
  )
    return null;
  const next = new URL(url);
  next.searchParams.set('num_turns', '20');
  return next.href;
}

/** 官方分页返回的 messages 是线性序列，前端在首节点前临时挂一个 paginated-root。
 * 只需要第一条的身份。官网消费 text() 时仅看 JSON 开头，避免为每次上滑再解析整页。 */
function firstUser(value: unknown): string | null {
  if (typeof value === 'string') {
    const prefix = value.slice(0, 32768);
    const match =
      /(?:^|[,\{])\s*"messages"\s*:\s*\[\s*\{\s*"id"\s*:\s*"([a-f0-9-]{36})"\s*,\s*"author"\s*:\s*\{\s*"role"\s*:\s*"user"/iu.exec(
        prefix,
      );
    return match?.[1] ?? null;
  }
  const messages = object(value)?.messages;
  const first = Array.isArray(messages) ? object(messages[0]) : null;
  return object(first?.author)?.role === 'user' ? machineId(first?.id) : null;
}

export function knownParent(body: unknown, id: string): EditParent | null {
  // 完整树仅为用户明确定位的这一条核对。超大响应交还官网，不复制大段正文或自行猜测父节点。
  if (typeof body === 'string' && body.length > 2_000_000) return null;
  const data = typeof body === 'string' ? (JSON.parse(body) as unknown) : body;
  const mapping = object(object(data)?.mapping);
  const node = object(mapping?.[id]);
  if (!node || object(object(node.message)?.author)?.role !== 'user') return null;
  return node.parent === null ||
    (typeof node.parent === 'string' && !!object(mapping?.[node.parent]))
    ? { id, parent: node.parent }
    : null;
}

/** 借用官网已经读取的结果。保留原 Response、消费方式、Promise 和异常，绝不另开一条正文流。 */
function tapRead(response: Response, use: (v: unknown) => void, report: () => void) {
  for (const k of ['text', 'json'] as const) {
    const original = response[k];
    Object.defineProperty(response, k, {
      configurable: true,
      writable: true,
      value: function (this: Response) {
        const result = Reflect.apply(original, this, arguments) as Promise<unknown>;
        void result.then(
          (v) => {
            try {
              use(v);
            } catch {
              report();
            }
          },
          () => undefined,
        );
        return result;
      },
    });
  }
}

export function watchHistory(
  win: Page,
  signal: AbortSignal,
  receive: (r: HistoryRead) => void,
  report: () => void,
) {
  const previous = win.fetch;
  // 官网可能在解锁、恢复阅读位置期间先清掉地址栏里的 message，再读取完整树。
  const landingChat = activeConversation(win.document);
  const landingMessage = historyMessageTarget(win.location.href);
  const smallMemory = (win.navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const wrapper: typeof fetch = function (this: unknown, input, init) {
    if (signal.aborted) return Reflect.apply(previous, this, arguments);
    const request = typeof input === 'object' && 'url' in input ? input : null;
    if ((init?.method ?? request?.method ?? 'GET').toUpperCase() !== 'GET')
      return Reflect.apply(previous, this, arguments);
    let url: URL;
    try {
      url = new URL(request?.url ?? String(input), win.location.href);
    } catch {
      return Reflect.apply(previous, this, arguments);
    }
    const match = url.origin === win.location.origin && PATH.exec(url.pathname);
    if (!match || match[2] !== activeConversation(win.document))
      return Reflect.apply(previous, this, arguments);
    const chat = match[2],
      full = match[1] === 'conversation',
      target =
        historyMessageTarget(win.location.href) ?? (landingChat === chat ? landingMessage : null);
    const memory = (
      win.performance as Performance & {
        memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
      }
    ).memory;
    const tight =
      (smallMemory !== undefined && smallMemory <= 4) ||
      !!(
        memory &&
        memory.jsHeapSizeLimit > 0 &&
        memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.75
      );
    const next = !request && olderPage(url, tight);
    const response = next
      ? previous.call(win, next, init)
      : (Reflect.apply(previous, this, arguments) as Promise<Response>);
    void response.then(
      (r) => {
        if (!r.ok || signal.aborted || !r.headers.get('content-type')?.includes('json')) return;
        try {
          tapRead(
            r,
            (body) => {
              if (!signal.aborted && activeConversation(win.document) === chat)
                receive({
                  chat,
                  full,
                  frontier: full ? null : firstUser(body),
                  edit: full && target ? knownParent(body, target) : null,
                });
            },
            report,
          );
        } catch {
          report();
        }
      },
      () => undefined,
    );
    return response;
  };
  win.fetch = wrapper;
  signal.addEventListener(
    'abort',
    () => {
      if (win.fetch === wrapper) win.fetch = previous;
    },
    { once: true },
  );
}

export function editMessageId(
  doc: Document,
  target: EventTarget | null,
  kind: 'pencil' | 'form',
): string | null {
  if (!(target instanceof doc.defaultView!.Element)) return null;
  const el = kind === 'form' ? userMessageEditForm(doc, target) : target.closest(PENCIL);
  const id = el?.closest(USER_UNIT_SELECTOR)?.getAttribute('data-chatgpt-search-message-ids');
  return id && MESSAGE_ID.test(id) ? id : null;
}

/** 完整树合并会替换消息节点，旧的铅笔可能已卸载。只在可见页按原来的消息编号重新定位。 */
export function editPencil(doc: Document, id: string): HTMLButtonElement | null {
  if (!MESSAGE_ID.test(id)) return null;
  const unit = activePage(doc).querySelector(
    `${USER_UNIT_SELECTOR}[data-chatgpt-search-message-ids="${id}"]`,
  );
  return unit?.querySelector<HTMLButtonElement>(PENCIL) ?? null;
}

export function firstRenderedUserId(doc: Document): string | null {
  return (
    activePage(doc)
      .querySelector(USER_UNIT_SELECTOR)
      ?.getAttribute('data-chatgpt-search-message-ids') ?? null
  );
}

/** 命中后官网会自行清理定位参数，发起历史读取时就记录所定位的消息。 */
export function historyMessageTarget(href: string): string | null {
  const query = new URL(href).searchParams;
  return machineId(query.get('message') ?? query.get('messageId'));
}
