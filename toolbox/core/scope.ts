/** 一个功能一次开启的寿命。使用页面自己的 AbortController，事件目标会收到同一环境的 signal。 */
export function createScope(
  makeController: () => AbortController,
  onError: (error: unknown) => void,
) {
  const controller = makeController();
  const pending = new Set<() => void>();

  function run(fn: () => void) {
    try {
      const result: unknown = fn();
      if (result && typeof result === 'object' && 'then' in result) {
        void Promise.resolve(result).catch(onError);
      }
    } catch (error) {
      onError(error);
    }
  }

  function own(cleanup: () => void): () => void {
    if (controller.signal.aborted) {
      run(cleanup);
      return () => undefined;
    }
    pending.add(cleanup);
    return () => {
      pending.delete(cleanup);
    };
  }

  function end(): void {
    if (controller.signal.aborted) return;
    controller.abort();
    // 先释放后来创建的资源，例如先摘下菜单监听，再移除承载菜单的节点。
    const list = [...pending].reverse();
    pending.clear();
    for (const cleanup of list) run(cleanup);
  }

  return { signal: controller.signal, own, end };
}

export type Scope = ReturnType<typeof createScope>;
