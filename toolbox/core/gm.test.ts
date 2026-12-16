import assert from 'node:assert/strict';
import test from 'node:test';
import { readPublicXImage } from './gm.ts';

interface TestDownload {
  anonymous: boolean;
  redirect: string;
  responseType: string;
  onload(result: { status: number; response: Blob; finalUrl?: string }): void;
  onabort(): void;
}

test('只有 X 的公开直图能进入油猴下载，返回图片时保持匿名且拒绝跳转', async (t) => {
  let intercepted: TestDownload | undefined;
  let runs = 0;
  const downloadKey = 'GM_xmlhttpRequest';
  const original = Reflect.getOwnPropertyDescriptor(globalThis, downloadKey);
  t.after(() => {
    if (original) Reflect.defineProperty(globalThis, downloadKey, original);
    else Reflect.deleteProperty(globalThis, downloadKey);
  });
  Reflect.set(globalThis, downloadKey, (request: TestDownload) => {
    runs++;
    intercepted = request;
    return { abort: () => request.onabort() };
  });
  const signal = new AbortController().signal;
  for (const url of [
    'https://other.example/media/a',
    'https://user@pbs.twimg.com/media/a',
    'https://pbs.twimg.com:444/media/a',
    'https://pbs.twimg.com/card/a',
  ]) {
    await assert.rejects(readPublicXImage(url, signal), /公开图片/);
  }
  assert.equal(runs, 0);
  const url = 'https://pbs.twimg.com/media/a?format=png';
  const first = readPublicXImage(url, signal);
  assert.equal(intercepted?.anonymous, true);
  assert.equal(intercepted?.redirect, 'error');
  assert.equal(intercepted?.responseType, 'blob');
  const image = new Blob(['x'], { type: 'image/png' });
  intercepted!.onload({ status: 200, response: image, finalUrl: url });
  assert.equal(await first, image);
  const redirect = readPublicXImage(url, signal);
  intercepted!.onload({
    status: 200,
    response: image,
    finalUrl: 'https://pbs.twimg.com/media/other',
  });
  await assert.rejects(redirect, /重定向/);
  const controller = new AbortController();
  const canceled = readPublicXImage(url, controller.signal);
  controller.abort();
  await assert.rejects(canceled, { name: 'AbortError' });
});
