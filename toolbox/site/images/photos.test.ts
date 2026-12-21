import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';
import { loadedGeneratedImage } from './photos.ts';
import { photoFile, promptsInMessage } from './prompt-source.ts';
import { sketchDialogs } from './sketch-surface.ts';

test('提示词按图片文件编号和页面上的图对应，没写提示词的图不收', () => {
  const part = (file: string, prompt: unknown) => ({
    content_type: 'image_asset_pointer',
    asset_pointer: file,
    metadata: { dalle: { prompt } },
  });
  const message = {
    author: { role: 'tool' },
    content: {
      parts: [
        part('sediment://file_0aa', ' 红色苹果 '),
        part('file-service://file-B-2', '青瓷杯'),
        part('sediment://file_0cc', ''),
        part('https://example.com/x.png', '外部图片'),
        '普通文字',
      ],
    },
  };
  assert.deepEqual(promptsInMessage(message), [
    ['file_0aa', '红色苹果'],
    ['file-B-2', '青瓷杯'],
  ]);
  assert.deepEqual(promptsInMessage({ content: { text: 'x' } }), []);
  const img = (props: unknown) =>
    ({ __reactFiber$t: { return: { memoizedProps: props } } }) as unknown as HTMLImageElement;
  assert.equal(photoFile(img({ image: { src: 'sediment://file_0aa' } })), 'file_0aa');
  assert.equal(photoFile(img({ item: { src: 'file-service://file-B-2' } })), 'file-B-2');
  assert.equal(photoFile(img({ image: { src: 'blob:https://chatgpt.com/1' } })), null);
});

test('输入气泡中的图、普通图片以及还没解码的生成图不计入已输出图片', async () => {
  const w = new Window();
  try {
    const doc = w.document as unknown as Document;
    const turn = doc.createElement('article');
    turn.innerHTML =
      '<div data-user-message-bubble="true"><img alt="Generated image"></div><div data-chatgpt-search-unit-key="first:user"><img alt="Image created"></div><img alt="普通图片">';
    const img = turn.lastElementChild as HTMLImageElement;
    for (const photo of turn.querySelectorAll('img')) {
      Object.defineProperties(photo, {
        complete: { value: true, configurable: true },
        naturalWidth: { value: 300 },
        naturalHeight: { value: 200 },
      });
    }
    assert.equal(loadedGeneratedImage(turn), null);
    img.alt = 'Generated image';
    Object.defineProperty(img, 'complete', { value: false, configurable: true });
    assert.equal(loadedGeneratedImage(turn), null);
    Object.defineProperty(img, 'complete', { value: true });
    assert.equal(loadedGeneratedImage(turn), img);
  } finally {
    await w.happyDOM.close();
  }
});

test('只有官网画板里可作画的画布算 Sketch，图表和弹窗外的画布不算', async () => {
  const w = new Window();
  try {
    const doc = w.document as unknown as Document;
    doc.body.innerHTML =
      '<canvas role="application"></canvas><div role="dialog" id="chart"><canvas></canvas></div>' +
      '<div role="dialog" id="sketch"><canvas role="application"></canvas><canvas></canvas></div>';
    const sketch = doc.querySelector('#sketch');
    assert.deepEqual(sketchDialogs(doc), [sketch]);
    assert.deepEqual(sketchDialogs(sketch!.querySelector('canvas')!), [sketch]);
  } finally {
    await w.happyDOM.close();
  }
});
