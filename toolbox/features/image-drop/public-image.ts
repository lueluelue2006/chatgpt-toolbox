import { tr } from '../../core/i18n.ts';
import { readPublicXImage } from '../../core/gm.ts';
import { xMediaUrl } from '../../site/x-images.ts';

const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const LOCAL_DOMAIN =
  /(?:^|\.)(?:localhost|local|lan|internal|intranet|corp|home|localdomain|test|invalid|example|onion|arpa)$/i;
const EXTENSION = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};
type RasterMime = keyof typeof EXTENSION;

/** 拖来的字符串来自其它网页，只接受绝对 HTTPS 公网域名。URL 会先规范化数字形式的 IP。 */
export function publicMediaUrl(raw: string): URL | null {
  const address = raw.trim();
  if (!/^https:\/\/[^@/?#]+(?:[/?#]|$)/i.test(address) || /[\s\\]/u.test(address)) return null;
  const url = URL.parse(address);
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  if (!DOMAIN.test(url.hostname) || LOCAL_DOMAIN.test(url.hostname)) return null;
  url.hash = '';
  return url;
}

/** URI 列表也能代表普通超链接。只有路径明确标出图片或属于 X 图片服务器的媒体路径才接管。 */
export function directImageUrl(raw: string): URL | null {
  const url = publicMediaUrl(raw);
  if (!url) return null;
  return xMediaUrl(url.href) ?? (/\.(?:jpe?g|png|webp|gif)$/i.test(url.pathname) ? url : null);
}

async function readImage(url: URL, win: Window, signal: AbortSignal): Promise<Blob> {
  // Chromium 用声明的目标地址空间核对 DNS 解析结果。公开域名也不能把请求重定向到内网。
  const options: RequestInit & { targetAddressSpace: 'public' } = {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    targetAddressSpace: 'public',
    signal,
  };
  let response: Response;
  try {
    response = await win.fetch(url.href, options);
  } catch {
    signal.throwIfAborted();
    if (!xMediaUrl(url.href)) throw new Error(tr('图片来源未允许公开读取，或网络连接失败。'));
    try {
      return await readPublicXImage(url.href, signal);
    } catch {
      signal.throwIfAborted();
      throw new Error(tr('无法读取这张 X 图片。请确认图片可公开访问及油猴的图片域名权限。'));
    }
  }
  if (!response.ok) throw new Error(tr('图片读取失败（HTTP {0}）。', response.status));
  if (response.redirected || (response.url && response.url !== url.href)) {
    throw new Error(tr('图片地址发生了跳转。'));
  }
  try {
    return await response.blob();
  } catch {
    signal.throwIfAborted();
    throw new Error(tr('图片下载未完成。'));
  }
}

function imageMime(bytes: Uint8Array): RasterMime | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  const header = String.fromCharCode(...bytes);
  if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) return 'image/gif';
  if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function filename(url: URL, type: RasterMime): string {
  let segment = url.pathname.split('/').at(-1) ?? '';
  try {
    segment = decodeURIComponent(segment);
  } catch {
    segment = '';
  }
  const stem = segment
    .replace(/\.[^.]+$/u, '')
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return `${stem || tr('网页图片')}.${EXTENSION[type]}`;
}

/** 官网接收真实 File。网页可能用 .jpg 地址返回错误页，所以先核对字节签名和服务端标注。 */
export async function fetchImageFile(input: URL, win: Window, signal: AbortSignal): Promise<File> {
  signal.throwIfAborted();
  const url = publicMediaUrl(input.href);
  if (!url) throw new Error(tr('需要可以公开读取的 HTTPS 图片地址。'));
  const blob = await readImage(url, win, signal);
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  signal.throwIfAborted();
  const type = imageMime(header);
  if (!type) throw new Error(tr('读取到的内容不是支持的 JPG、PNG、GIF 或 WebP 图片。'));
  const declared = (blob.type.split(';')[0] || '')
    .trim()
    .toLowerCase()
    .replace(/^image\/(?:jpg|pjpeg)$/, 'image/jpeg')
    .replace(/^image\/x-png$/, 'image/png');
  if (declared && declared !== 'application/octet-stream' && declared !== type) {
    throw new Error(tr('图片内容与服务器标注的文件类型不一致。'));
  }
  const page = win.document.defaultView ?? globalThis;
  // 油猴拿到的 Blob 可能来自另一个执行环境。用当前页面的 File，跨环境时明确传递字节。
  const body: BlobPart =
    Object.getPrototypeOf(blob) === page.Blob.prototype ? blob : await blob.arrayBuffer();
  signal.throwIfAborted();
  return new page.File([body], filename(url, type), { type });
}
