import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { EN } from './en.ts';
import { locale, pickLanguage, setLanguage, tr } from './i18n.ts';

const CHINESE = /[\u4e00-\u9fff]/;
const slots = (text: string) => [...text.matchAll(/\{\d\}/g)].map(String).sort();

test('面板里选过的语言优先，否则跟随网页；网页语言还没就绪时看上次的，再看浏览器', () => {
  assert.equal(pickLanguage('zh', 'en-US', 'en-US'), 'zh');
  assert.equal(pickLanguage('en', 'zh-CN', 'zh-CN'), 'en');
  assert.equal(pickLanguage('auto', 'zh-CN', 'en-US'), 'zh');
  assert.equal(pickLanguage(undefined, 'de-DE', 'zh-CN'), 'en');
  assert.equal(pickLanguage(undefined, '', 'zh-CN', 'en-US'), 'zh');
  assert.equal(pickLanguage(undefined, '', undefined, 'zh-TW'), 'zh');
});

test('切到英文后按位置代入数值，切回中文显示原文', (t) => {
  t.after(() => setLanguage('zh'));
  assert.equal(tr('{0}并发送', tr('翻译成英文')), '翻译成英文并发送');
  setLanguage('en');
  assert.equal(locale(), 'en-US');
  assert.equal(tr('{0}并发送', tr('翻译成英文')), 'Send with “Translate to English”');
  assert.equal(tr('啥意思'), 'What does this mean?');
});

test('英文版不夹中文，代入的位置和中文一一对应', () => {
  for (const [chinese, english] of Object.entries(EN)) {
    assert.doesNotMatch(english, CHINESE);
    assert.ok(english.trim(), chinese);
    assert.deepEqual(slots(english), slots(chinese), chinese);
  }
});

test('会显示的中文都经过 tr，对照表里也没有用不到的条目', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  // 这两处固定双语，给看不懂当前语言的人用。
  const bilingual = new Set(['core/i18n.ts', 'core/en.ts', 'panel/language.ts']);
  const used = new Set<string>();
  const missed: string[] = [];
  for (const folder of ['core', 'features', 'panel', 'site', 'storage'])
    for (const name of readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' })) {
      const file = join(folder, name);
      if (!file.endsWith('.ts') || file.endsWith('.test.ts') || bilingual.has(file)) continue;
      const tree = ts.createSourceFile(
        file,
        readFileSync(join(root, file), 'utf8'),
        ts.ScriptTarget.Latest,
        true,
      );
      const visit = (node: ts.Node): void => {
        if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
          const text = ts.isTemplateExpression(node)
            ? node.head.text + node.templateSpans.map((span) => span.literal.text).join('')
            : node.text;
          const { parent } = node;
          const wrapped = ts.isCallExpression(parent) && parent.expression.getText() === 'tr';
          if (wrapped) used.add(text);
          // 选择器里的中文用来认官网按钮，不显示。
          else if (CHINESE.test(text) && !text.includes('aria-label='))
            missed.push(file + ' ' + text);
        }
        ts.forEachChild(node, visit);
      };
      visit(tree);
    }
  assert.deepEqual(missed, []);
  assert.deepEqual(
    Object.keys(EN).filter((key) => !used.has(key)),
    [],
  );
});
