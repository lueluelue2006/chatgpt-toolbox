import { onComposerKey } from '../input/composer-keys.ts';
import { composer } from '../page.ts';

const queueing = new WeakSet<Document>();

/** 队列自己发出下一条时（byQueue）标明这次点击。读者没有动手，阅读位置不该跟着新问题走。 */
export function clickSubmit<T>(doc: Document, byQueue: boolean, click: () => T): T {
  if (byQueue) queueing.add(doc);
  try {
    return click();
  } finally {
    queueing.delete(doc);
  }
}

/**
 * 报告输入框里可能触发发送的动作：回车组合键，或点击输入框里的按钮。Pro 确认最终也点击同一个
 * 官网按钮，所以不看事件是否可信，只把队列的自动发送单独标出来。最后一次动作就是紧接着那个请求的起点。
 */
export function onComposerSubmit(
  doc: Document,
  signal: AbortSignal,
  owner: 'clock' | 'reading',
  submitted: (byQueue: boolean) => void,
): void {
  const win = doc.defaultView!;
  onComposerKey(doc, owner, signal, (event) => {
    if (event.key === 'Enter' && !event.repeat) submitted(false);
  });
  win.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof win.Element)) return;
      const button = event.target.closest('button');
      // Dot 的输入框没有 form。
      if (button && (composer(doc)?.contains(button) || button.closest('[data-composer-body]')))
        submitted(queueing.has(doc));
    },
    { capture: true, signal },
  );
}
