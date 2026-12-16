import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Window } from 'happy-dom';
import { xImageAt } from './x-images.ts';

test('同一帖中选第二张就使用第二张的直链，目标不明确时交还浏览器', async () => {
  const win = new Window({ url: 'https://x.com/' });
  try {
    const doc = win.document as unknown as Document;
    const photo = doc.createElement('a');
    photo.href = '/account/status/42/photo/2';
    const second = doc.createElement('img');
    second.src = 'https://pbs.twimg.com/media/second?format=jpg&name=large';
    photo.append(second);
    assert.equal(xImageAt(photo)?.href, second.src);

    const first = doc.createElement('img');
    first.src = 'https://pbs.twimg.com/media/first?format=jpg&name=large';
    photo.prepend(first);
    assert.equal(xImageAt(photo), null);
    assert.equal(xImageAt(second)?.href, second.src);
    const post = doc.createElement('a');
    post.href = '/account/status/42';
    post.append(first);
    assert.equal(xImageAt(post), null);
  } finally {
    await win.happyDOM.abort();
  }
});
