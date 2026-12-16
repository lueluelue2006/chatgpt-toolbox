import { draftField } from './controls.ts';

// 在 window 捕获同一次输入。按职责排序，使设置中独立开关功能后，队列仍比实际发送先接到按键。
// clock 和 reading 只记录发送动作，从不拦截，所以排在最前。
const order = ['clock', 'reading', 'queue', 'confirm', 'input'] as const;
type Owner = (typeof order)[number];
type Handler = (event: KeyboardEvent) => void;
const documents = new WeakMap<Document, ReturnType<typeof listen>>();

function listen(doc: Document) {
  const win = doc.defaultView!;
  const lifetime = new win.AbortController();
  const options = { capture: true, signal: lifetime.signal };
  const handlers = new Map<Owner, Handler>();
  let composing: EventTarget | null = null;
  let committed: EventTarget | null = null;
  let commitTime = 0;
  win.addEventListener(
    'compositionstart',
    (e) => {
      composing = e.target;
      committed = null;
    },
    options,
  );
  win.addEventListener(
    'compositionend',
    (e) => {
      composing = null;
      committed = e.target;
      commitTime = win.performance.now();
    },
    options,
  );
  win.addEventListener(
    'keyup',
    (e) => {
      if (e.key === 'Enter') committed = null;
    },
    options,
  );
  win.addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented || !(e.target instanceof win.Node)) return;
      const field = draftField(doc);
      if (!field?.contains(e.target)) return;
      const inComposition = e.isComposing || e.keyCode === 229 || e.target === composing;
      const justCommitted = e.target === committed && win.performance.now() - commitTime < 45;
      if (inComposition || (justCommitted && e.key === 'Enter')) {
        // 让系统确认候选词，但不让网页把同一次回车解释成发送或插话。
        if (e.key === 'Enter') {
          e.stopImmediatePropagation();
          if (justCommitted && !inComposition) e.preventDefault();
        }
        return;
      }
      for (const owner of order) {
        handlers.get(owner)?.(e);
        if (e.defaultPrevented || e.cancelBubble) break;
      }
    },
    options,
  );
  return { handlers, lifetime };
}

/** 只路由当前对话或 Dot 输入框的键盘事件，不影响搜索、菜单和其他标签页。 */
export function onComposerKey(
  doc: Document,
  owner: Owner,
  signal: AbortSignal,
  handle: Handler,
): void {
  if (signal.aborted) return;
  const entry = documents.get(doc) ?? listen(doc);
  documents.set(doc, entry);
  entry.handlers.set(owner, handle);
  signal.addEventListener(
    'abort',
    () => {
      if (entry.handlers.get(owner) === handle) entry.handlers.delete(owner);
      if (!entry.handlers.size) {
        entry.lifetime.abort();
        documents.delete(doc);
      }
    },
    { once: true },
  );
}
