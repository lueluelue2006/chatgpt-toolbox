type Props = Record<string, unknown>;
interface Fiber {
  memoizedState?: { memoizedState?: unknown; next?: Fiber['memoizedState'] | null } | null;
  return?: Fiber | null;
  alternate?: Fiber | null;
  stateNode?: { current?: Fiber };
  memoizedProps?: Props;
}

function rootOf(fiber: Fiber): Fiber {
  let node = fiber;
  while (node.return) node = node.return;
  return node;
}

/**
 * 官网按钮的部分状态只存在于 React 组件中，而按钮关联的 Fiber 可能仍在上一次渲染的树上。
 * 根暴露 current 时，以它核对原节点或其 alternate 的归属，两边都对不上就返回 null。
 * 根未暴露 current 时沿用按钮关联的节点，其属性仅供调用方按所需字段进一步核对。
 */
export function committedFiber(element: Element): Fiber | null {
  const key = Object.keys(element).find((name) => name.startsWith('__reactFiber$'));
  const fiber = key ? (element as unknown as Record<string, Fiber>)[key] : null;
  if (!fiber) return null;
  const root = rootOf(fiber);
  const current = root.stateNode?.current;
  if (!current || current === root) return fiber;
  return fiber.alternate && rootOf(fiber.alternate) === current ? fiber.alternate : null;
}

/** 从指定原生控件向上。调用方须验证它需要的字段、数据形状和当前适用的页面。 */
export function* committedProps(element: Element): Generator<Props> {
  let fiber = committedFiber(element);
  for (let depth = 0; fiber && depth < 150; depth += 1, fiber = fiber.return ?? null) {
    if (fiber.memoizedProps && typeof fiber.memoizedProps === 'object') yield fiber.memoizedProps;
  }
}

export function firstCommittedProps(
  element: Element,
  predicate: (props: Props) => boolean,
): Props | null {
  for (const props of committedProps(element)) if (predicate(props)) return props;
  return null;
}
