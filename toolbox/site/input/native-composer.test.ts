import assert from 'node:assert/strict';
import test from 'node:test';
import { Window as Browser } from 'happy-dom';
import { submitComposerKey } from './native-composer.ts';

// happy-dom 的 form 不能附加 React 标记，真正提交成功的一步在官网上验收。
test('不是用户亲自按下的键，或认不出官网编辑器时，交回调用方改点发送按钮', (t) => {
  const browser = new Browser({ url: 'https://chatgpt.com/' });
  t.after(() => browser.happyDOM.close());
  const doc = browser.document as unknown as Document;
  const win = doc.defaultView!;
  doc.body.innerHTML =
    '<form data-composer-placement="home"><div data-composer-markdown contenteditable="true">hi</div></form>';
  const key = (isTrusted: boolean) => {
    const event = new win.KeyboardEvent('keydown', { key: 'Enter', metaKey: true });
    Object.defineProperty(event, 'isTrusted', { value: isTrusted });
    return event;
  };
  assert.equal(submitComposerKey(doc, key(false)), false);
  assert.equal(submitComposerKey(doc, key(true)), false);
});
