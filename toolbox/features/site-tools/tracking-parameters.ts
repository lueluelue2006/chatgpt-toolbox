export interface UrlCut {
  start: number;
  end: number;
}

interface SourceView {
  text: string;
  offset(index: number): number;
}

const AMPERSAND = /&(?:amp;)*(?:amp;|#0*38;|#x0*26;)/giu;
const ASCII_ESCAPE = /%([0-7][\da-f])/giu;
const ascii = (value: string) => String.fromCharCode(parseInt(value.slice(1), 16));
const absolute = /^(?:https?:)?\/\//iu;
const relative = /^(?:\/|\.{1,2}\/|\?|#|(?![a-z][\w+.-]*:)[\w./%~-]+[?#])/iu;
const destination =
  /^(?:url|u|uri|link|href|target|dest(?:ination)?|redirect(?:_?(?:to|url|uri))?|return_?(?:to|url)|continue|next|uddg|adurl|imgurl)$/iu;
const redirectPath = /\/(?:url|redirect|out|away|link)\/?$/iu;
const isDestination = (key: string, path: string) =>
  destination.test(key) || (key === 'q' && redirectPath.test(path));

function slice(view: SourceView, start: number, end: number): SourceView {
  return { text: view.text.slice(start, end), offset: (i) => view.offset(start + i) };
}

/** 每个转义单元只解成一个 ASCII 字符，记录它在原文的位置。最终只删区间，
 * 所以保留下来的签名值、加号、百分号大小写和 HTML 分隔符都沿用原来的写法。 */
function decode(view: SourceView, pattern: RegExp, unit: (raw: string) => string): SourceView {
  const parts: string[] = [];
  const offsets: number[] = [];
  let next = 0;
  const keep = (end: number) => {
    parts.push(view.text.slice(next, end));
    for (let i = next; i < end; i++) offsets.push(view.offset(i));
  };
  for (const match of view.text.matchAll(pattern)) {
    keep(match.index);
    parts.push(unit(match[0]));
    offsets.push(view.offset(match.index));
    next = match.index + match[0].length;
  }
  if (!next) return view;
  keep(view.text.length);
  offsets.push(view.offset(view.text.length));
  return { text: parts.join(''), offset: (i) => offsets[i]! };
}

function keyName(raw: string): string {
  let key = raw;
  for (let i = 0; i < 4 && key.includes('%'); i++) {
    const next = key.replace(ASCII_ESCAPE, ascii);
    if (next === key) break;
    key = next;
  }
  return key;
}

function target(value: SourceView, cuts: UrlCut[], depth: number): void {
  // 跳转服务可能把完整目标编码两遍。只读独立 URL，不在搜索词、签名或正文里盲目解码。
  let view = value;
  for (let i = 0; i < 4 && !absolute.test(view.text) && !relative.test(view.text); i++) {
    const next = decode(view, ASCII_ESCAPE, ascii);
    if (next === view) return;
    view = next;
  }
  inspect(view, cuts, depth);
}

function query(
  view: SourceView,
  marker: number,
  begin: number,
  end: number,
  route: string,
  cuts: UrlCut[],
  depth: number,
): void {
  const tracking: UrlCut[] = [];
  let firstKept = -1;
  let hasValue = false;
  for (let start = begin; start <= end;) {
    const amp = view.text.indexOf('&', start);
    const stop = amp < 0 || amp > end ? end : amp;
    const pair = view.text.slice(start, stop);
    const eq = pair.indexOf('=');
    const key = keyName(eq < 0 ? pair : pair.slice(0, eq));
    if (/^utm_/iu.test(key)) tracking.push({ start, end: stop });
    else {
      if (firstKept < 0) firstKept = start;
      if (pair) hasValue = true;
      if (depth < 4 && eq >= 0 && isDestination(key, route))
        target(slice(view, start + eq + 1, stop), cuts, depth + 1);
    }
    if (stop === end) break;
    start = stop + 1;
  }
  if (!tracking.length) return;
  const remove = (start: number, stop: number) =>
    cuts.push({ start: view.offset(start), end: view.offset(stop) });
  if (!hasValue) {
    remove(marker, end);
    return;
  }
  if (firstKept > begin) remove(begin, firstKept);
  for (const part of tracking) {
    if (part.start > firstKept) remove(part.start - 1, part.end);
  }
}

function inspect(input: SourceView, cuts: UrlCut[], depth: number): void {
  if (!absolute.test(input.text) && !relative.test(input.text)) return;
  const view = decode(input, AMPERSAND, () => '&');
  const url = URL.parse(view.text, 'https://chatgpt.com/');
  if (!url || !/^https?:$/u.test(url.protocol)) return;
  const hash = view.text.indexOf('#');
  const end = hash < 0 ? view.text.length : hash;
  const question = view.text.indexOf('?');
  if (question >= 0 && question < end)
    query(view, question, question + 1, end, url.pathname, cuts, depth);
  if (hash < 0) return;
  const fragment = view.text.slice(hash + 1);
  if (fragment.startsWith(':~:')) return;
  const inner = fragment.indexOf('?');
  const section = view.text.indexOf('#', hash + 1);
  const fragmentEnd = section < 0 ? view.text.length : section;
  if (inner >= 0) {
    // 哈希路由也有查询串。普通锚点保留原文，只识别官网错接在锚点后的来源标记。
    if (
      /^(?:!?\/|\?)/u.test(fragment) ||
      /(?:^|&)utm_source=chatgpt(?:\.com)?(?:&|$)/iu.test(fragment.slice(inner + 1))
    ) {
      const mark = hash + 1 + inner;
      if (mark < fragmentEnd)
        query(view, inner === 0 ? hash : mark, mark + 1, fragmentEnd, url.pathname, cuts, depth);
    }
  } else if (/^(?:[\w%.-]+=|utm_)/iu.test(fragment))
    query(view, hash, hash + 1, fragmentEnd, url.pathname, cuts, depth);
}

/** 提供同一组原文区间给地址和分散在多个 DOM 文本节点里的网址标签。 */
export function trackingCuts(source: string): UrlCut[] {
  if (!/(?:utm|%[\da-f]{2})/iu.test(source)) return [];
  const cuts: UrlCut[] = [];
  const start = source.length - source.trimStart().length;
  inspect({ text: source.trim(), offset: (i) => start + i }, cuts, 0);
  return cuts.sort((a, b) => a.start - b.start);
}

export function cleanUrl(source: string): string {
  const cuts = trackingCuts(source);
  if (!cuts.length) return source;
  const parts: string[] = [];
  let from = 0;
  for (const cut of cuts) {
    parts.push(source.slice(from, cut.start));
    from = cut.end;
  }
  return parts.join('') + source.slice(from);
}

/** 同一浮层有时展示安全跳转入口，却复制最终地址。只为核对本次 Copy 展开目标，
 * 实际打开和复制时始终沿用官网交来的那个网址。 */
export function matchesPreviewUrl(value: string, expected: string): boolean {
  if (!absolute.test(value.trim())) return false;
  const reference = URL.parse(cleanUrl(expected));
  if (!reference) return false;
  const given = URL.parse(cleanUrl(value.trim()), reference);
  if (!given || !/^https?:$/u.test(given.protocol)) return false;
  if (given.href === reference.href) return true;
  const paths = (url: URL) => {
    const found = new Set([url.href]);
    for (const href of found) {
      const current = new URL(href);
      for (const [key, val] of current.searchParams) {
        if (!isDestination(keyName(key), current.pathname)) continue;
        let next = val;
        for (let i = 0; i < 3 && !absolute.test(next) && !relative.test(next); i++) {
          const decoded = next.replace(ASCII_ESCAPE, ascii);
          if (decoded === next) break;
          next = decoded;
        }
        if (!absolute.test(next) && !relative.test(next)) continue;
        const target = URL.parse(cleanUrl(next), current);
        if (target && /^https?:$/u.test(target.protocol)) found.add(target.href);
        if (found.size >= 12) return found;
      }
    }
    return found;
  };
  const potential = paths(reference);
  return [...paths(given)].some((path) => potential.has(path));
}
