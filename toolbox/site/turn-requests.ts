import { tr } from '../core/i18n.ts';
import { requestMetadata, routeKind, type TurnObservation } from './turn-metadata.ts';
import { TurnStreamBoundary } from './turn-stream.ts';
import { observeInlineEdit } from './sending/inline-edit.ts';

export type { TurnKind, TurnMode, TurnObservation, TurnPhase } from './turn-metadata.ts';
type PageWindow = Window & typeof globalThis;
type Subscriber = {
  listener: (event: TurnObservation) => void;
  error: (message: string) => void;
  streams: boolean;
  signal: AbortSignal;
  blocked?: (event: TurnObservation, reason: string) => void;
};
type Preflight = (event: TurnObservation) => string | null;

const hubs = new WeakMap<PageWindow, RequestHub>();

function forWindow(win: PageWindow): RequestHub {
  let hub = hubs.get(win);
  if (!hub) {
    hub = new RequestHub(win);
    hubs.set(win, hub);
  }
  return hub;
}

/** 用户显式选了模型预设后可核对实际字段，不确定时拒绝发送。此接口无权改写模型、正文或请求。 */
export function guardTurnRequests(
  win: PageWindow,
  signal: AbortSignal,
  check: Preflight,
): () => void {
  if (signal.aborted) return () => {};
  const hub = forWindow(win);
  const unsubscribe = () => {
    signal.removeEventListener('abort', unsubscribe);
    hub.removeGuard(check);
  };
  hub.addGuard(check);
  signal.addEventListener('abort', unsubscribe, { once: true });
  return unsubscribe;
}

/**
 * 订阅官网自己发起的请求。在原生 fetch 已接手后同步发出 dispatch，后续只观察响应的副本。
 * 原请求、原响应和原 Promise 始终由官网持有。卸载最后一个订阅会释放流读取器和自有包装。
 */
export function observeTurnRequests(
  win: PageWindow,
  signal: AbortSignal,
  listener: Subscriber['listener'],
  onError = (message: string) => win.console.warn(tr('[工具箱·发送观察]'), message),
  options: { streams?: boolean; blocked?: Subscriber['blocked'] } = {},
): () => void {
  if (signal.aborted) return () => {};
  const hub = forWindow(win);
  const lifetime = new AbortController();
  const subscription = {
    listener,
    error: onError,
    streams: options.streams ?? true,
    blocked: options.blocked,
    signal: lifetime.signal,
  };
  const unsubscribe = () => {
    signal.removeEventListener('abort', unsubscribe);
    lifetime.abort();
    hub.remove(subscription);
  };
  hub.add(subscription);
  signal.addEventListener('abort', unsubscribe, { once: true });
  return unsubscribe;
}

class RequestHub {
  private readonly subscribers = new Set<Subscriber>();
  private readonly guards = new Set<Preflight>();
  private readonly readers = new Set<ReadableStreamDefaultReader<Uint8Array>>();
  private readonly win: PageWindow;
  private readonly previous: typeof fetch;
  private readonly wrapper: typeof fetch;
  private inlineEdit?: ReturnType<typeof observeInlineEdit>;
  private generation = 0;

  constructor(win: PageWindow) {
    this.win = win;
    this.previous = win.fetch;
    const hub = this;
    this.wrapper = function (this: unknown, input, init) {
      const checked = hub.guards.size ? hub.describeSafely(input, init) : null;
      if (checked) {
        const reason = hub.check(checked);
        if (reason) {
          // 本地核验拒绝发生在原生 fetch 之前。队列可以确定尚未发出；计时不应收到 dispatch。
          hub.blocked(checked, reason);
          return Promise.reject(new DOMException(reason, 'AbortError'));
        }
      }
      // 保留实参个数、this 和 Promise 本身，官网仍可自行处理取消、失败与重试。
      const args = arguments.length === 1 ? ([input] as const) : ([input, init] as const);
      const response = Reflect.apply(hub.previous, this, args) as Promise<Response>;
      if (hub.subscribers.size) {
        const event = checked ?? hub.describeSafely(input, init);
        if (event) hub.afterDispatch(event, response);
      }
      return response;
    };
    win.fetch = this.wrapper;
  }

  add(subscription: Subscriber): void {
    this.subscribers.add(subscription);
  }

  addGuard(check: Preflight): void {
    this.inlineEdit ??= observeInlineEdit(this.win.document);
    this.guards.add(check);
  }
  removeGuard(check: Preflight): void {
    if (!this.guards.delete(check)) return;
    if (!this.guards.size) {
      this.inlineEdit?.stop();
      this.inlineEdit = undefined;
    }
    this.releaseIfUnused();
  }

  remove(subscription: Subscriber): void {
    if (this.subscribers.delete(subscription)) this.releaseIfUnused();
  }

  private check(event: TurnObservation): string | null {
    if (event.kind === 'resume') return null;
    this.inlineEdit?.identify(event);
    for (const guard of this.guards) {
      try {
        const reason = guard({ ...event });
        if (reason) return reason;
      } catch {
        this.warn(tr('模型预设的发前核验未完成。'));
        return tr('模型预设无法核实，请切回官网档位后重试。');
      }
    }
    return null;
  }

  private releaseIfUnused(): void {
    if (![...this.subscribers].some((sub) => sub.streams)) {
      for (const reader of this.readers) {
        this.readers.delete(reader);
        void reader.cancel().catch(() => this.warn(tr('流副本已失效，读取器将在结束时释放。')));
      }
    }
    if (this.subscribers.size) return;
    this.generation += 1;
    if (this.guards.size) return;
    // 其它扩展可能在我们之后包了一层。此时留一个纯透传函数，避免覆盖它的 fetch。
    if (this.win.fetch === this.wrapper) {
      this.win.fetch = this.previous;
      hubs.delete(this.win);
    }
  }

  private describeSafely(input: RequestInfo | URL, init?: RequestInit): TurnObservation | null {
    try {
      return this.describe(input, init);
    } catch {
      this.warn(tr('网页请求信息不可读取，本次观察已跳过。'));
      return null;
    }
  }

  private afterDispatch(event: TurnObservation, response: Promise<Response>): void {
    const generation = this.generation;
    this.emit(event);
    void response
      .then(
        (result) => {
          if (generation !== this.generation) return;
          const received: TurnObservation = {
            ...event,
            phase: 'response',
            at: Date.now(),
            httpStatus: result.status,
          };
          this.emit(received);
          if (
            [...this.subscribers].some((sub) => sub.streams) &&
            result.ok &&
            result.headers.get('content-type')?.toLowerCase().includes('text/event-stream')
          ) {
            void this.watchStream(received, result, generation);
          }
        },
        () => {
          if (generation === this.generation)
            this.emit({ ...event, phase: 'network-error', at: Date.now() });
        },
      )
      .catch(() => this.warn(tr('官网响应信息不可读取，本次状态保持未知。')));
  }

  private describe(input: RequestInfo | URL, init?: RequestInit): TurnObservation | null {
    const request = typeof input === 'object' && 'url' in input ? input : null;
    const address = request ? request.url : String(input);
    const url = new URL(address, this.win.location.href);
    if (url.origin !== this.win.location.origin) return null;
    const kind = routeKind(url.pathname, (init?.method ?? request?.method ?? 'GET').toUpperCase());
    if (!kind) return null;
    const now = Date.now();
    return {
      kind,
      phase: 'dispatch',
      at: now,
      dispatchedAt: now,
      requestId: this.win.crypto.randomUUID(),
      ...requestMetadata(init?.body, this.win.location.pathname),
      terminal: false,
      httpStatus: null,
    };
  }

  private async watchStream(
    event: TurnObservation,
    response: Response,
    generation: number,
  ): Promise<void> {
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const boundary = new TurnStreamBoundary();
    try {
      reader = response.clone().body?.getReader();
      if (!reader) return;
      this.readers.add(reader);
      const decoder = new TextDecoder('utf-8', { fatal: true });
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done || generation !== this.generation) break;
        boundary.push(decoder.decode(chunk.value, { stream: true }));
        if (boundary.protocolComplete) {
          // 只释放自己的响应副本。官网的原始 reader 会自行结束；它可能马上取消网络连接。
          void reader.cancel().catch(() => undefined);
          break;
        }
      }
      if (generation !== this.generation || !this.readers.has(reader)) return;
      boundary.push(decoder.decode());
      this.emit({
        ...event,
        phase: boundary.cleanStream ? 'stream-end' : 'stream-error',
        at: Date.now(),
        terminal: boundary.cleanStream && (boundary.terminal || boundary.protocolComplete),
        finalAssistant: boundary.cleanStream && boundary.finalAssistant,
        cleanStream: boundary.cleanStream,
        transportDone: boundary.transportDone,
        conversationId: boundary.conversationId ?? event.conversationId,
        imagePrompts: boundary.imagePrompts,
      });
    } catch {
      if (reader) void reader.cancel().catch(() => this.warn(tr('流副本已失效。')));
      if (generation === this.generation)
        this.emit({
          ...event,
          phase: 'stream-error',
          at: Date.now(),
          imagePrompts: boundary.imagePrompts,
        });
    } finally {
      if (reader) {
        this.readers.delete(reader);
        reader.releaseLock();
      }
    }
  }

  private emit(event: TurnObservation): void {
    for (const subscriber of this.subscribers) {
      if (!subscriber.streams && (event.phase === 'stream-end' || event.phase === 'stream-error'))
        continue;
      try {
        subscriber.listener({ ...event });
      } catch {
        this.notifyError(subscriber, tr('观察回调未完成，官网请求已照常处理。'));
      }
    }
  }

  private blocked(event: TurnObservation, reason: string): void {
    for (const subscriber of this.subscribers) {
      try {
        subscriber.blocked?.({ ...event }, reason);
      } catch {
        this.notifyError(subscriber, tr('未能通知本地发送已暂停。'));
      }
    }
  }

  private warn(message: string): void {
    for (const subscriber of this.subscribers) this.notifyError(subscriber, message);
  }

  private notifyError(subscriber: Subscriber, message: string): void {
    try {
      subscriber.error(message);
    } catch {
      this.win.console.warn(tr('[工具箱·发送观察] 诊断监听不可用'));
    }
  }
}
