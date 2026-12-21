import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';
import { recoverQuote, rememberQuote } from './quote.ts';

test('相同段落出现两次，原句被重新分词后还会落在原来那一次', async (t) => {
  const win = new Window();
  t.after(() => win.happyDOM.close());
  const doc = win.document as unknown as Document;
  const turn = doc.createElement('article');
  const sentence = '段首文字'.repeat(12) + '要保持的阅读位置' + '段尾文字'.repeat(12);
  const first = doc.createElement('p');
  first.textContent = sentence;
  const second = first.cloneNode(true) as HTMLElement;
  turn.append(first, second);
  const offset = sentence.indexOf('读');
  const quote = rememberQuote(turn, { text: second.firstChild as Text, offset });
  assert.ok(quote);

  const split = doc.createElement('span');
  split.textContent = sentence.slice(offset - 3);
  second.replaceChildren(doc.createTextNode(sentence.slice(0, offset - 3)), split);
  const point = recoverQuote(turn, quote);
  assert.equal(point?.text, split.firstChild);
  assert.equal(point?.offset, 3);
  first.textContent = '已切换到另一条内容';
  assert.equal(recoverQuote(first, quote), null);
});

test('文字前后的 span 整体合并，跨节点片段仍定位到相同字符', async (t) => {
  const win = new Window();
  t.after(() => win.happyDOM.close());
  const doc = win.document as unknown as Document;
  const message = doc.createElement('p');
  const old = ['前一部分，', '中间', '继续读的目标句。'].map((value) => doc.createTextNode(value));
  message.append(...old);
  const quote = rememberQuote(message, { text: old[1]!, offset: 1 });
  assert.ok(quote);
  message.textContent = '前一部分，中间继续读的目标句。';
  const restored = recoverQuote(message, quote);
  assert.ok(restored);
  assert.equal(restored.text.data[restored.offset], '间');
});
