import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import { draftAttachments, sameDraftAttachments } from './attachment-state.ts';

test('官网给截图改名并重挂预览时沿用同次上传，同名的新上传不能接替原草稿', (t) => {
  const win = new Browser();
  t.after(() => win.happyDOM.close());
  const doc = win.document as unknown as Document;
  doc.body.innerHTML =
    '<form data-composer-placement="thread"><div data-composer-attachments data-visible-attachments></div></form>';
  const tray = doc.querySelector('[data-composer-attachments]')!;
  const preview = (filename: string, uploadId: string) => {
    const button = doc.createElement('button');
    button.setAttribute('aria-label', 'Remove ' + filename);
    Object.assign(button, { __reactFiber$test: { memoizedProps: { attachment: { uploadId } } } });
    tray.replaceChildren(button);
    return draftAttachments(doc);
  };
  const original = preview('image.png', 'first-upload');
  assert.equal(sameDraftAttachments(original, preview('image(2).png', 'first-upload')), true);
  assert.equal(sameDraftAttachments(original, preview('image.png', 'second-upload')), false);
  assert.equal(sameDraftAttachments(original, []), false);
});
