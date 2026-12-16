import { activePage } from './page.ts';
import { committedProps } from './react.ts';
import { object } from './turn-metadata.ts';

export interface PageQuery {
  queryKey: unknown[];
  getObserversCount(): number;
  fetch(): Promise<unknown>;
  state: { data?: unknown };
}
interface QueryCache {
  findAll(filter: { queryKey: unknown[] }): PageQuery[];
  find(filter: { queryKey: unknown[]; exact: true }): PageQuery | undefined;
}

/** 官网在页头所在的页面作用域挂载查询缓存，里面有它已经读过的对话原始数据。
 * 查找要沿组件树向上走一百多层，只在用户操作或新图片出现这类低频时刻调用。 */
export function queryCache(doc: Document): QueryCache | null {
  const page = activePage(doc);
  for (const props of committedProps(page.querySelector('header') ?? page)) {
    const provider = object(props.value);
    for (const client of [provider, object(provider?.queryClient)]) {
      if (typeof client?.getQueryCache !== 'function') continue;
      const cache = object(client.getQueryCache());
      if (typeof cache?.findAll === 'function' && typeof cache.find === 'function')
        return cache as unknown as QueryCache;
    }
  }
  return null;
}
