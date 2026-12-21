import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { fetchImageFile, publicMediaUrl } from './public-image.ts';

const png = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZDUkAAAAASUVORK5CYII=',
    'base64',
  ),
);
const source = new URL('https://images.example.org/photos/snow.jpg?size=full');

function usePage(t: TestContext, fetcher: typeof fetch): Window {
  const dom = new TestWindow({ url: 'https://chatgpt.com/' });
  t.after(() => dom.happyDOM.close());
  const win = dom as unknown as Window;
  win.fetch = fetcher;
  return win;
}

test('公网真实图片作为页面的 File 返回，名称来自路径并按实际格式保存', async (t) => {
  const win = usePage(t, async (input, init) => {
    assert.equal(input, source.href);
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.mode, 'cors');
    assert.equal(init?.redirect, 'error');
    assert.equal(init?.referrerPolicy, 'no-referrer');
    assert.equal(
      (init as RequestInit & { targetAddressSpace?: string }).targetAddressSpace,
      'public',
    );
    return new Response(png, { headers: { 'content-type': 'image/png' } });
  });
  const image = await fetchImageFile(source, win, new AbortController().signal);
  assert.equal(image.name, 'snow.png');
  assert.equal(image.type, 'image/png');
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png);
});

test('地址须为公开 HTTPS 域名，禁止凭证、另选端口、IP 文字、私网域和模糊网址', () => {
  for (const invalid of [
    'https://localhost/a.png',
    'https://a.lan/a.png',
    'https://home.arpa/x',
    'https://foo.localhost/x',
    'https://192.168.0.1/a.png',
    'https://2130706433/a.png',
    'https://[::1]/a.jpg',
    'https://printer/a.png',
    'https://someone:secret@example.org/q.png',
    'https://@example.org/q.png',
    'https://example.org:8443/a.png',
    'https:example.org/pic.jpg',
    'https://example.org./a.png',
    'http://images.example.org/img.png',
    'data:image/png,foo',
    'file:///a',
    'blob:https://example.org/x',
  ])
    assert.equal(publicMediaUrl(invalid), null);
  assert.equal(
    publicMediaUrl('https://photos.example.org:443/picture.png#fragment')?.href,
    'https://photos.example.org/picture.png',
  );
});

test('请求前拒绝私网目标和已取消的操作', async (t) => {
  let calls = 0;
  const win = usePage(t, async () => {
    calls += 1;
    return new Response(png);
  });
  await assert.rejects(
    fetchImageFile(new URL('https://127.0.0.1/a.jpg'), win, new AbortController().signal),
    /公开读取/,
  );
  await assert.rejects(fetchImageFile(source, win, AbortSignal.abort()), { name: 'AbortError' });
  assert.equal(calls, 0);
});

test('网页返回 HTML、SVG、损坏的文件或与内容矛盾的 MIME 时拒绝附件', async (t) => {
  for (const [data, type] of [
    ['<html>error</html>', 'image/png'],
    ['<svg xmlns="http://www.w3.org/2000/svg"/>', 'image/svg+xml'],
    [png, 'text/html'],
    [png, 'image/jpeg'],
    ['oops', 'application/octet-stream'],
  ] as const) {
    const win = usePage(t, async () => new Response(data, { headers: { 'content-type': type } }));
    await assert.rejects(fetchImageFile(source, win, new AbortController().signal), /图片|类型/);
  }
});

test('跨域读取失败的提示不带网址，普通站点不请求油猴后备', async (t) => {
  const win = usePage(t, async () => {
    throw new TypeError('https://untrusted.example.org/?sensitive=example');
  });
  await assert.rejects(fetchImageFile(source, win, new AbortController().signal), {
    message: '图片来源未允许公开读取，或网络连接失败。',
  });
});
