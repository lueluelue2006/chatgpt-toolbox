/**
 * 官网挪动时间线都是调用滚动区自己的 scrollTo。浏览器要到下一帧才派发 scroll 事件，那时跳动已经画出来了，
 * 所以直接在这个节点上接住调用：官网照常滚，滚完立刻告诉 moved。只改这一个节点，撤回后恢复原样。
 */
export function watchScrollTo(host: HTMLElement, moved: (top: number) => void): () => void {
  const own = Object.getOwnPropertyDescriptor(host, 'scrollTo');
  const native = host.scrollTo;
  function scrollTo(this: HTMLElement, ...args: [ScrollToOptions?] | [number, number]): void {
    Reflect.apply(native, this, args);
    const top = typeof args[0] === 'object' ? args[0].top : args[1];
    if (typeof top === 'number') moved(top);
  }
  Object.defineProperty(host, 'scrollTo', {
    configurable: true,
    writable: true,
    value: scrollTo,
  });
  return () => {
    // 之后若有别的脚本又包了一层，就不去拆它的。
    if (host.scrollTo !== scrollTo) return;
    if (own) Object.defineProperty(host, 'scrollTo', own);
    else Reflect.deleteProperty(host, 'scrollTo');
  };
}
