import { cleanUrl } from './tracking-parameters.ts';

export { cleanUrl } from './tracking-parameters.ts';

const startOfUrl =
  /(\]\([ \t]*<?|^ {0,3}\[[^\]\n]+\]:[ \t]*<?)(?=(?:https?:\/\/|\/|\.{1,2}\/|[?#]|[\w./%~-]+[?#]))|https?:\/\/|(?<![\w:/])\/\/(?=[^\s/])|(?<![\w@./:-])((?:[a-z0-9-]+\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+))(?=\/)/gimu;
const boundary = /[\s<>"\x60|，。；！？、：「」『』【】《》（）［］｛｝“”‘’]/u;
const close: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

function urlEnd(text: string, from: number, markup: boolean): number {
  const stack: string[] = [];
  let i = from;
  while (i < text.length) {
    const ch = text[i]!;
    if (markup ? /[\s<>]/u.test(ch) : boundary.test(ch) || text.startsWith('**', i)) break;
    if (!markup && ch === "'" && !/[\p{L}\p{N}]/u.test(text[i + 1] ?? '')) break;
    if (ch === '\\' && /[()[\]]/u.test(text[i + 1] ?? '')) {
      i += 2;
      continue;
    }
    if (close[ch]) stack.push(close[ch]);
    else if (')]}'.includes(ch) && stack.pop() !== ch) break;
    if ((ch === ',' || ch === ';') && /^https?:\/\//iu.test(text.slice(i + 1, i + 9))) break;
    i++;
  }
  while (!markup && i > from && /[.,!?:;…]/u.test(text[i - 1]!)) i--;
  return i;
}

/** Markdown 的右括号后可能立即接下一条链接。扫描只前进到当前网址末尾，随后的文字仍可单独识别。 */
function cleanProse(text: string): string {
  const start = new RegExp(startOfUrl);
  const parts: string[] = [];
  let from = 0;
  for (let match = start.exec(text); match; match = start.exec(text)) {
    const begin = match.index + (match[1]?.length ?? 0);
    const end = urlEnd(text, begin, !!match[1] || text[begin - 1] === '<');
    if (end <= begin) continue;
    const prefix = match[2] ? 'https://' : '';
    parts.push(
      text.slice(from, begin),
      cleanUrl(prefix + text.slice(begin, end)).slice(prefix.length),
    );
    from = end;
    start.lastIndex = end;
  }
  return parts.join('') + text.slice(from);
}

function cleanOutsideCode(text: string): string {
  const spans = text.split(/(\x60+)/u);
  let result = '';
  for (let i = 0; i < spans.length; i++) {
    const part = spans[i]!;
    if (!part.startsWith('\x60')) {
      result += cleanProse(part);
      continue;
    }
    const next = spans.indexOf(part, i + 1);
    if (next < 0) result += part;
    else {
      result += spans.slice(i, next + 1).join('');
      i = next;
    }
  }
  return result;
}

/** 官网复制整条回复时提供 Markdown。保留围栏、缩进代码和可跨行的行内代码，包括原换行符。 */
export function cleanMessageText(text: string): string {
  if (!/(?:utm|%[\da-f]{2})/iu.test(text)) return text;
  let fence = '';
  const result: string[] = [];
  let prose = '';
  for (const line of text.match(/[^\r\n]*(?:\r\n|\r|\n|$)/gu) ?? []) {
    if (!line) continue;
    const quoted = line.replace(/^(?: {0,3}>[ \t]?)+/u, '');
    const mark = /^ {0,3}(\x60{3,}|~{3,})/u.exec(quoted)?.[1] ?? '';
    if (!fence && !mark && !/^(?: {4}|\t)/u.test(quoted)) {
      prose += line;
      continue;
    }
    if (prose) result.push(cleanOutsideCode(prose));
    prose = '';
    result.push(line);
    if (!fence) fence = mark;
    else if (mark[0] === fence[0] && mark.length >= fence.length && quoted.trim() === mark)
      fence = '';
  }
  return result.join('') + cleanOutsideCode(prose);
}
