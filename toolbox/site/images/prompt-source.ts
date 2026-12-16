import { activeConversation } from '../page.ts';
import { queryCache } from '../query-cache.ts';
import { firstCommittedProps } from '../react.ts';
import { object } from '../turn-metadata.ts';

/** 图片文件编号。历史数据、回复流和图片组件用的是同一个编号，提示词靠它和图片对上。 */
const FILE = /^(?:sediment|file-service):\/\/(file[-_][\w-]+)/u;
const fileId = (value: unknown): string | null =>
  typeof value === 'string' ? (FILE.exec(value)?.[1] ?? null) : null;

/** 页面上的 src 是临时的 blob 地址，原始编号在图片组件的 image 或 item 上。 */
export function photoFile(img: HTMLImageElement): string | null {
  const source = (props: Record<string, unknown>) =>
    fileId(object(props.image)?.src) ?? fileId(object(props.item)?.src);
  const props = firstCommittedProps(img, (candidate) => source(candidate) !== null);
  return props && source(props);
}

/** 生图工具的结果消息：每张图一个 part，提示词在 metadata.dalle.prompt。没写提示词的图不收。 */
export function promptsInMessage(message: unknown): [file: string, prompt: string][] {
  const parts = object(object(message)?.content)?.parts;
  if (!Array.isArray(parts)) return [];
  return parts.flatMap((part): [string, string][] => {
    const file = fileId(object(part)?.asset_pointer);
    const prompt = object(object(object(part)?.metadata)?.dalle)?.prompt;
    return file && typeof prompt === 'string' && prompt.trim() ? [[file, prompt.trim()]] : [];
  });
}

/** 官网打开对话时已经把消息读进缓存，这里只查不请求。刚生成的图不在其中，由回复流补上。 */
export function cachedPrompts(doc: Document): Map<string, string> {
  const chat = activeConversation(doc);
  const query =
    chat && queryCache(doc)?.find({ queryKey: ['chatgpt-conversation', chat], exact: true });
  const mapping = object(object(query && query.state.data)?.mapping) ?? {};
  return new Map(Object.values(mapping).flatMap((node) => promptsInMessage(object(node)?.message)));
}
