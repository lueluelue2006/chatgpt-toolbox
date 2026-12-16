import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';
import { cleanCopiedText, cleanHtml, cleanUriList } from './clipboard.ts';
import { cleanMessageText, cleanUrl } from './clean-urls.ts';

test('清理参数时保住签名的大小写、重复参数、哈希和未知编码', () => {
  assert.equal(
    cleanUrl('https://example.org/r?a=A%2bb%20c&UtM_source=x&a=2&%75tm_medium=y&bad%xx=1#p'),
    'https://example.org/r?a=A%2bb%20c&a=2&bad%xx=1#p',
  );
  assert.equal(cleanUrl('//example.org/r?utm_only=1#pos'), '//example.org/r#pos');
  assert.equal(
    cleanUrl('https://example.org/#try?utm_source=x'),
    'https://example.org/#try?utm_source=x',
  );
  assert.equal(cleanUrl('mailto:a@example.org?utm_source=x'), 'mailto:a@example.org?utm_source=x');
});

test('消息复制清理正文链接，保留括号、句号、代码块和行内代码', () => {
  const url = 'https://example.org/r?utm_source=x';
  const code = String.fromCharCode(96);
  const fence = code.repeat(3);
  const rest = ['    ' + url, code + url + code, fence + 'txt', url, fence].join('\n');
  const text = '[参考](' + url + ')。' + '\n' + rest;
  assert.equal(cleanMessageText(url + '。下一句'), 'https://example.org/r。下一句');
  assert.equal(cleanMessageText('**' + url + '**继续'), '**https://example.org/r**继续');
  assert.equal(
    cleanMessageText('[源](' + url + ')，参考。'),
    '[源](https://example.org/r)，参考。',
  );
  assert.equal(cleanMessageText(text), '[参考](https://example.org/r)。\n' + rest);
  assert.equal(
    cleanMessageText('(https://example.org/Alpha_(test)?utm_medium=x).'),
    '(https://example.org/Alpha_(test)).',
  );
});

test('富文本保留链接内样式以及 pre 中逐字展示的链接', async () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const url = 'https://example.org/file?utm_source=x';
    const html =
      '<p><a href="' +
      url +
      '"><b>资料</b></a></p><pre><a href="' +
      url +
      '">' +
      url +
      '</a></pre>';
    assert.equal(
      cleanHtml(doc, html),
      '<p><a href="https://example.org/file"><b>资料</b></a></p><pre><a href="' +
        url +
        '">' +
        url +
        '</a></pre>',
    );
  } finally {
    await win.happyDOM.close();
  }
});

test('保留应用 id、语言、重复业务参数和原始编码，支持卡片里的相对地址和 HTML 分隔符', () => {
  for (const [raw, expected] of [
    [
      'https://play.google.com/store/apps/details?utm_source=a&id=game&UTM_medium=b&hl=de&utm_source=c',
      'https://play.google.com/store/apps/details?id=game&hl=de',
    ],
    [
      '/out?%2575tm_source=x&amp;id=A%2bb+%20&amp;id=C&#38;uTm_term=z#download',
      '/out?id=A%2bb+%20&amp;id=C#download',
    ],
    [
      'https://pdalife.com/game#download?utm_source=chatgpt.com',
      'https://pdalife.com/game#download',
    ],
    [
      'https://example.org/#/guide?lang=zh&utm_source=x#item',
      'https://example.org/#/guide?lang=zh#item',
    ],
    ['https://example.org/#utm_source=x&lang=en', 'https://example.org/#lang=en'],
    [
      'https://example.org/#:~:text=read%20utm_source',
      'https://example.org/#:~:text=read%20utm_source',
    ],
    [
      'https://example.org/search?q=utm_source%3Dliteral&signature=A%2bB',
      'https://example.org/search?q=utm_source%3Dliteral&signature=A%2bB',
    ],
  ] as const) {
    assert.equal(cleanUrl(raw), expected);
    assert.equal(cleanUrl(expected), expected);
  }
});

test('编码两次的跳转仍经原跳转服务，目标自身的有效参数及百分号写法保持原样', () => {
  const target =
    'https://play.google.com/store/apps/details?id=com.example&%75tm_source=chatgpt.com&hl=de#reviews';
  const wanted = 'https://play.google.com/store/apps/details?id=com.example&hl=de#reviews';
  const wrap = (url: string) => {
    const nested = encodeURIComponent(encodeURIComponent(url)).replaceAll('3A', '3a');
    return '/redirect?signature=A%2b+B&url=' + nested;
  };
  assert.equal(cleanUrl(wrap(target) + '&utm_medium=chat'), wrap(wanted));
  assert.equal(
    cleanUrl('/url?q=' + encodeURIComponent(target)),
    '/url?q=' + encodeURIComponent(wanted),
  );
  assert.equal(
    cleanUrl('/search?q=' + encodeURIComponent(target)),
    '/search?q=' + encodeURIComponent(target),
  );
});

test('相邻 Markdown 链接、全角括号和跨行代码不会吞掉下一段文字', () => {
  const ref = 'https://libertycity.net/file?utm_source=chatgpt.com';
  const plain = 'https://libertycity.net/file';
  assert.equal(
    cleanMessageText('[一](' + ref + ')[二](' + ref + ')。'),
    '[一](' + plain + ')[二](' + plain + ')。',
  );
  assert.equal(cleanMessageText('看（' + ref + '）然后继续'), '看（' + plain + '）然后继续');
  assert.equal(
    cleanMessageText('[条目](/out?lang=de&utm_source=x) 和 //example.org/?utm_id=y'),
    '[条目](/out?lang=de) 和 //example.org/',
  );
  const tick = String.fromCharCode(96);
  const code = tick + '示例\n' + ref + tick;
  assert.equal(cleanMessageText(code + '\n' + ref), code + '\n' + plain);
  assert.equal(cleanUrl('  files/read?utm_id=abc&lang=en  '), '  files/read?lang=en  ');
  assert.equal(
    cleanMessageText('[下载](files/read?utm_source=chatgpt.com#p)'),
    '[下载](files/read#p)',
  );
  assert.equal(
    cleanMessageText("[资料](https://example.org/O'Reilly（书）?id=3&utm_source=x)"),
    "[资料](https://example.org/O'Reilly（书）?id=3)",
  );
  assert.equal(
    cleanMessageText('[libertycity.net/file?utm_source=x](' + ref + ')'),
    '[libertycity.net/file](' + plain + ')',
  );
});

test('预览展示跳转地址时可以复制直链，URI 列表保留注释、换行与其它地址', () => {
  const raw = 'https://play.google.com/store/apps/details?id=game&utm_source=chatgpt.com#reviews';
  const clean = 'https://play.google.com/store/apps/details?id=game#reviews';
  const wrapper = 'https://example.org/out?url=' + encodeURIComponent(encodeURIComponent(raw));
  const action = { kind: 'link', expectedHref: wrapper } as const;
  assert.equal(cleanCopiedText(raw, action), clean);
  assert.equal(
    cleanCopiedText(wrapper, { kind: 'link', expectedHref: clean }),
    'https://example.org/out?url=' + encodeURIComponent(encodeURIComponent(clean)),
  );
  const unrelated = raw.replace('id=game', 'id=other');
  assert.equal(
    cleanUriList('# ' + raw + '\r\n' + raw + '\r\n' + unrelated, action),
    '# ' + raw + '\r\n' + clean + '\r\n' + unrelated,
  );
});

test('网址文字跨越多个内联节点时只删除对应字符，保留格式和代码', async () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const link =
      '<a href="https://example.org/?keep=a&amp;utm_source=chat#p"><span>https://example.org/?keep=a&amp;ut</span><b>m_source=chat</b><i>#p</i></a>';
    assert.equal(
      cleanHtml(doc, link),
      '<a href="https://example.org/?keep=a#p"><span>https://example.org/?keep=a</span><b></b><i>#p</i></a>',
    );
    assert.equal(cleanHtml(doc, '<pre>' + link + '</pre>'), '<pre>' + link + '</pre>');
  } finally {
    await win.happyDOM.close();
  }
});
