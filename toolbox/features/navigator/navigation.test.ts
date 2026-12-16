import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window as DomWindow } from 'happy-dom';
import { mountedMessages } from '../../site/navigation.ts';
import { Catalog, weave } from './catalog.ts';
import { labelAt, locateQuote, quoteAt } from './quote.ts';
import { daysLeft, expired, isPin, PIN_LIFETIME, type Pin } from './records.ts';
import { rowsFor } from './rows.ts';

test('先挂载较新的页面，再向上载入时按共同条目拼接且不重复', () => {
  const later = weave(['m3', 'm5'], ['m3', 'm4', 'm5', 'm6']);
  assert.deepEqual(later, ['m3', 'm4', 'm5', 'm6']);
  const earlier = weave(later, ['m1', 'm2', 'm3'], true);
  assert.deepEqual(weave(earlier, ['m5', 'm6']), ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']);
  assert.deepEqual(weave(later, ['m1'], true), ['m1', 'm3', 'm4', 'm5', 'm6']);
});

test('一段文字在同一回复重复时用前后文消歧，官网编辑后不会误用旧像素', () => {
  const quote = { exact: '相同的句子', prefix: '第二段：', suffix: '在这里', offset: 3, focus: 2 };
  const text = '第一段：相同的句子结束了。新的介绍。第二段：相同的句子在这里。';
  assert.equal(locateQuote(text, quote), text.lastIndexOf('相同的句子') + 2);
  assert.equal(locateQuote('这段话已经被编辑', quote), null);
  const prior = '开头一行。\n\n紧跟新段落。';
  const flowed = '开头一行。 紧跟新段落。';
  assert.equal(locateQuote(flowed, quoteAt(prior, prior.indexOf('新段'))!), flowed.indexOf('新段'));
  const long = '甲'.repeat(900) + '🚲看这里' + '乙'.repeat(100);
  const origin = long.indexOf('看这里');
  assert.equal(
    locateQuote('添加的前言' + long, quoteAt(long, origin)!),
    origin + '添加的前言'.length,
  );
});

test('图钉标题从点中的那一行或那一句开始，不显示上一行', () => {
  const lines = '143 三人成虎144 四海升平145 五体投地146 六根清净';
  const from = lines.indexOf('145');
  assert.equal(labelAt(lines, lines.indexOf('体投'), [from, lines.indexOf('146')]), '145 五体投地');
  const prose = '先说结论。这样改最稳妥，原因在后面。';
  assert.equal(
    labelAt(prose, prose.indexOf('最稳'), [0, prose.length]),
    '这样改最稳妥，原因在后面。',
  );
  const long = '很长的一句'.repeat(12) + '重点在这里';
  assert.equal(labelAt(long, long.indexOf('重点'), [0, long.length]), '重点在这里');
});

const pin: Pin = {
  id: 'm',
  kind: 'pin',
  created: 1000,
  target: {
    conversation: 'sample',
    title: '测试对话',
    messageId: 'message-x',
    turnId: '',
    role: 'user',
    label: '消息',
  },
};

test('图钉满 30 天到期，4.x 的已移除图钉一并清理，收藏和收藏夹不被认作图钉', () => {
  assert.equal(expired(pin, 1000 + PIN_LIFETIME - 1), false);
  assert.equal(expired(pin, 1000 + PIN_LIFETIME), true);
  assert.equal(expired({ ...pin, deleted: 2000 }, 3000), true);
  assert.equal(daysLeft(pin, 1000), 30);
  assert.equal(daysLeft(pin, 1000 + PIN_LIFETIME - 5), 1);
  assert.equal(isPin(pin), true);
  assert.equal(isPin({ ...pin, kind: 'favorite' }), false);
  assert.equal(isPin({ id: 'f', kind: 'folder', name: '例子' }), false);
});

test('图钉页默认只列当前对话，查看全部时按对话分组并注明剩余天数', () => {
  const catalog = new Catalog(undefined as unknown as Document);
  const other = { ...pin, id: 'o', target: { ...pin.target, conversation: 'b', title: '另一个' } };
  const filters = { section: 'pins' as const, all: false, query: '' };
  const list = (all: boolean) =>
    rowsFor({ ...filters, all }, catalog, [pin, other], 'sample', undefined, 1000);
  assert.deepEqual(
    list(false).map((row) => row.id),
    ['m'],
  );
  assert.match(list(false)[0]!.hint, /30 天后自动清理/);
  assert.equal(list(true).filter((row) => row.kind === 'heading').length, 2);
});

test('只取可见页的消息，助手嵌套正文只登记一次，可用官网原生消息键定位旧图钉', async () => {
  const page = new DomWindow({ url: 'https://chatgpt.com/c/sample' });
  try {
    const doc = page.document as unknown as Document;
    const id = '12345678-9999-4000-8000-111111111111';
    doc.body.innerHTML =
      '<main data-app-shell-active-page="false"><div data-turn-key="hidden">' +
      '<div data-user-message-bubble="true">隐藏页</div></div></main>' +
      '<main data-app-shell-active-page="true"><div data-turn-key="turn">' +
      '<div data-chatgpt-search-unit-key="unit:0:user" data-chatgpt-search-message-ids="' +
      id +
      '">' +
      '<div data-user-message-bubble="true">提问</div></div>' +
      '<div data-markdown-text-style="assistant-message"><div data-markdown-text-style="assistant-message">回答</div></div>' +
      '</div></main>';
    const items = mountedMessages(doc),
      catalog = new Catalog(doc);
    assert.deepEqual(
      items.map((entry) => entry.label),
      ['提问', '回答'],
    );
    assert.equal(items[0]?.aliases.includes(id), true);
    catalog.refresh();
    assert.equal(catalog.find({ ...pin.target, messageId: id })?.label, '提问');
    const filters = { section: 'messages' as const, all: false, query: '回答' };
    assert.deepEqual(
      rowsFor(filters, catalog, [], 'sample').map((r) => r.title),
      ['回答'],
    );
  } finally {
    await page.happyDOM.abort();
  }
});
