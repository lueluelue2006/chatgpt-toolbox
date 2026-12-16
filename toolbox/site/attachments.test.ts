import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Window } from 'happy-dom';
import { attachImage, droppedOnComposer } from './attachments.ts';

test('照片走当前输入框的照片选项一次，草稿、相机和其它附件入口保持原样', async () => {
  const win = new Window({ url: 'https://chatgpt.com/' });
  try {
    const doc = win.document as unknown as Document;
    const form = doc.createElement('form');
    const draft = doc.createElement('textarea');
    draft.value = '写到一半的草稿';
    form.append(draft);
    const labels = ['Take a photo', 'Attach files', 'Attach photos or videos', 'Attach photos'];
    const changes: string[] = [];
    for (const label of labels) {
      const input = doc.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.accept = label === 'Attach files' ? '' : 'image/*';
      input.setAttribute('aria-label', label);
      if (label === 'Take a photo') input.setAttribute('capture', 'environment');
      input.addEventListener('change', () => changes.push(`${label}:${input.files?.[0]?.name}`));
      form.append(input);
    }
    doc.body.append(form);
    const file = new win.File(['图片字节'], '第二张.png', { type: 'image/png' }) as unknown as File;
    attachImage(form, file);
    assert.deepEqual(changes, ['Attach photos:第二张.png']);
    assert.equal(draft.value, '写到一半的草稿');
  } finally {
    await win.happyDOM.abort();
  }
});

test('用户在另一个内容区松手时不接管拖放', async () => {
  const win = new Window({ url: 'https://chatgpt.com/' });
  try {
    const doc = win.document as unknown as Document;
    const form = doc.createElement('form');
    form.dataset.composerPlacement = 'home';
    const input = doc.createElement('textarea');
    form.append(input);
    const other = doc.createElement('section');
    doc.body.append(form, other);
    const targets: (HTMLFormElement | null)[] = [];
    doc.addEventListener('drop', (event) => targets.push(droppedOnComposer(doc, event)));
    input.dispatchEvent(new win.Event('drop', { bubbles: true }) as unknown as Event);
    other.dispatchEvent(new win.Event('drop', { bubbles: true }) as unknown as Event);
    assert.deepEqual(targets, [form, null]);
  } finally {
    await win.happyDOM.abort();
  }
});
