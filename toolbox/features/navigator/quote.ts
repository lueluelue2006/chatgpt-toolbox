import type { TextQuote } from './records.ts';

/** 留下命中点周围的短文本和前后文，避免把整条聊天消息写入图钉。 */
export function quoteAt(text: string, point: number): TextQuote | undefined {
  if (!text.trim()) return undefined;
  const position = Math.max(0, Math.min(text.length, point));
  const start = Math.max(0, position - 24);
  const end = Math.min(text.length, start + 80);
  return {
    exact: text.slice(start, end),
    prefix: text.slice(Math.max(0, start - 32), start),
    suffix: text.slice(end, end + 32),
    offset: start,
    focus: position - start,
  };
}

/**
 * 图钉在列表里显示的文字。原句为了准确定位会带上前文，直接拿来显示，看到的就是上一行。
 * 这里从点中的那一行或那一句开始。句子太长时从点中的地方开始，保证看得到点的是什么。
 */
export function labelAt(text: string, point: number, [from, to]: [number, number]): string {
  let start = from;
  for (const stop of text.slice(from, point).matchAll(/[。！？；.!?;\n]/gu))
    start = from + stop.index + 1;
  if (point - start > 24) start = point;
  // 点在很短的加粗词或标点上时，接着显示后面的文字。
  const end = to - start >= 6 ? to : text.length;
  return text
    .slice(start, Math.min(end, start + 80))
    .replace(/\s+/g, ' ')
    .trim();
}

function contextScore(text: string, start: number, quote: TextQuote): number {
  let score = 0;
  for (let i = 1; i <= quote.prefix.length; i++) {
    if (text[start - i] !== quote.prefix[quote.prefix.length - i]) break;
    score++;
  }
  const end = start + quote.exact.length;
  for (let i = 0; i < quote.suffix.length; i++) {
    if (text[end + i] !== quote.suffix[i]) break;
    score++;
  }
  return score;
}

/** 官网在前面插入文字后字符偏移会变。先用原句和邻接文本匹配，偏移只用作并列时的依据。 */
function expectedOffset(text: string, quote: TextQuote): number {
  let expected = quote.offset;
  if (quote.graphemeOffset !== undefined && Number.isFinite(quote.graphemeOffset)) {
    let i = 0;
    for (const segment of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(
      text,
    )) {
      expected = segment.index;
      if (i++ >= quote.graphemeOffset) break;
    }
  }
  return expected;
}

function exactPoint(text: string, quote: TextQuote, expected: number): number | null {
  let best = -1;
  let bestScore = -1;
  let bestDistance = Infinity;
  for (let at = text.indexOf(quote.exact); at !== -1; at = text.indexOf(quote.exact, at + 1)) {
    const score = contextScore(text, at, quote);
    const distance = Math.abs(at - expected);
    if (score > bestScore || (score === bestScore && distance < bestDistance)) {
      best = at;
      bestScore = score;
      bestDistance = distance;
    }
  }
  return best < 0 ? null : best + Math.max(0, Math.min(quote.focus, quote.exact.length));
}

/** 连续空白的排版可能改变。保留每个折叠后字符的原始位置，定位结果仍是 DOM 的 UTF-16 偏移。 */
function compact(text: string): { text: string; offsets: number[] } {
  const offsets: number[] = [];
  const pieces: string[] = [];
  let space = false;
  for (let i = 0; i < text.length; i++) {
    const nextSpace = /\s/u.test(text[i]!);
    if (!space || !nextSpace) {
      offsets.push(i);
      pieces.push(nextSpace ? ' ' : text[i]!);
    }
    space = nextSpace;
  }
  offsets.push(text.length);
  return { text: pieces.join(''), offsets };
}

export function locateQuote(text: string, quote: TextQuote): number | null {
  if (!quote.exact) return null;
  const expected = expectedOffset(text, quote);
  const hit = exactPoint(text, quote, expected);
  if (hit !== null || quote.exact.trim().length < 8) return hit;
  const page = compact(text);
  const needle = compact(quote.exact);
  const mapped = page.offsets.findIndex((offset) => offset >= expected);
  const point = exactPoint(
    page.text,
    {
      ...quote,
      exact: needle.text,
      prefix: compact(quote.prefix).text,
      suffix: compact(quote.suffix).text,
      focus: Math.max(
        0,
        needle.offsets.findIndex((offset) => offset >= quote.focus),
      ),
    },
    mapped < 0 ? page.text.length : mapped,
  );
  return point === null ? null : (page.offsets[point] ?? null);
}
