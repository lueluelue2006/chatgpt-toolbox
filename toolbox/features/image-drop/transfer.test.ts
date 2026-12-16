import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { hasWebDrag, imageFromTransfer, X_IMAGE_TYPE } from './transfer.ts';

const image = 'https://pbs.twimg.com/media/second?format=jpg&name=large';
const otherImage = 'https://pbs.twimg.com/media/first?format=jpg&name=large';
const post = 'https://x.com/example/status/12345/photo/2';

async function read(items: Record<string, string>, withFile = false): Promise<string | null> {
  const win = new TestWindow();
  try {
    const data = new win.DataTransfer();
    for (const [type, value] of Object.entries(items)) data.setData(type, value);
    if (withFile) data.items.add(new win.File(['file'], 'existing.png'));
    const url = imageFromTransfer(
      data as unknown as DataTransfer,
      win.document as unknown as Document,
    );
    return url?.href ?? null;
  } finally {
    await win.happyDOM.close();
  }
}

test('多图帖子以源页标记的具体图片为准', async () => {
  assert.equal(
    await read({
      [X_IMAGE_TYPE]: image,
      'text/html': `<a href="${post}"><img src="${otherImage}"><img src="${image}"></a>`,
      'text/uri-list': post,
    }),
    image,
  );
  assert.equal(await read({ [X_IMAGE_TYPE]: 'https://other.org/looks-like-x.jpg' }), null);
});

test('链接包着图片时读取图片自己，空源和不同图片混在一起时保留原生操作', async () => {
  assert.equal(
    await read({
      'text/html': `<a href="${post}"><img src="${image}"></a>`,
      'text/uri-list': post,
    }),
    image,
  );
  assert.equal(await read({ 'text/html': `<img src="${image}"><img src="${image}">` }), image);
  assert.equal(
    await read({
      'text/html': `<img src="${image}"><img src="${otherImage}">`,
      'text/uri-list': image,
    }),
    null,
  );
  assert.equal(await read({ 'text/html': '<img src="">', 'text/uri-list': image }), null);
});

test('普通链接、选中文字、多个图片链接和携带原生文件的拖放交给官网', async () => {
  assert.equal(await read({ 'text/uri-list': post, 'text/plain': post }), null);
  assert.equal(await read({ 'text/plain': '请看 https://example.org/image.jpg' }), null);
  assert.equal(await read({ 'text/uri-list': `${image}\r\n${otherImage}` }), null);
  assert.equal(await read({ 'text/uri-list': image }, true), null);
  assert.equal(hasWebDrag(['Files', 'text/html']), false);
  assert.equal(hasWebDrag(['Files', X_IMAGE_TYPE], false), true);
  assert.equal(hasWebDrag(['text/uri-list']), true);
});

test('URI 列表确认绝对图片地址，HTML 相对路径只能由一致的图片直链补全', async () => {
  const direct = 'https://images.example.org/gallery/photo.PNG?v=1';
  assert.equal(await read({ 'text/uri-list': `#comment\r\n${direct}\r\n` }), direct);
  assert.equal(
    await read({ 'text/html': '<img src="photo.PNG?v=1">', 'text/uri-list': direct }),
    direct,
  );
  assert.equal(await read({ 'text/html': '<img src="other.PNG">', 'text/uri-list': direct }), null);
  assert.equal(
    await read({ 'text/html': '<img src="https://images.example.org/render?id=12">' }),
    'https://images.example.org/render?id=12',
  );
});
