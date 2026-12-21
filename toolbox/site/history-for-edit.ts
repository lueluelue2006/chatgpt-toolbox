import { queryCache } from './query-cache.ts';
import { object } from './turn-metadata.ts';
import { knownParent, type EditParent } from './conversation-history.ts';

/** 打印和历史定位共用官网已有的完整历史加载器。这里仅运行挂载中的“准备历史”
 * 查询，官网自己检查解锁状态并合并消息树。打印界面、凭证和消息提交均不参与。 */
export async function loadEditParent(
  doc: Document,
  chat: string,
  id: string,
): Promise<EditParent | null> {
  const cache = queryCache(doc);
  if (!cache) return null;
  const queries = cache
    .findAll({ queryKey: ['chatgpt-print-history'] })
    .filter(
      (q) =>
        q.queryKey.length === 3 &&
        q.queryKey[2] === chat &&
        typeof q.getObserversCount === 'function' &&
        q.getObserversCount() > 0 &&
        typeof q.fetch === 'function',
    );
  if (queries.length !== 1) return null;
  const query = queries[0];
  await query.fetch();
  const all = cache.find({
    queryKey: ['chatgpt-conversation-full', query.queryKey[1], chat],
    exact: true,
  });
  const data = object(all?.state.data);
  return data?.conversation_id === chat ? knownParent(data, id) : null;
}
