import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window as TestWindow } from 'happy-dom';
import { createSettings } from '../core/settings.ts';
import { reserveModelKeys } from '../features/models/reserved-keys.ts';
import { shortcutRow, type TextField } from './shortcut-row.ts';

test('编辑原有两组按键时取消不会改动设置；追加保存、停用再启用和多行 Prompt 能原样读回', async () => {
  const browser = new TestWindow();
  const win = browser as unknown as Window & typeof globalThis,
    doc = win.document;
  const signal = new win.AbortController();
  reserveModelKeys(win, signal.signal);
  const values = new Map<string, unknown>();
  const settings = createSettings(
    {
      read: (k) => values.get(k),
      write: (k, v) => {
        values.set(k, v);
      },
      observe: () => () => {},
    },
    (error) => {
      throw error;
    },
  );
  const field: TextField = {
    kind: 'shortcut',
    key: 'input.shortcut.de',
    label: '翻译成德语并发送',
    defaultValue: 'Ctrl+KeyD,Alt+KeyG',
    featureName: '输入',
    featureId: 'input',
  };
  const prompt: TextField = {
    ...field,
    kind: 'multiline',
    key: 'input.prompt.de',
    label: '翻译成德语的 Prompt',
    defaultValue: '翻译成德语',
  };
  try {
    const row = shortcutRow(doc, settings, field, prompt, signal.signal);
    doc.body.append(row);
    const press = (text: string) => {
      const b = [...row.querySelectorAll('button')].find((n) => n.textContent === text);
      assert.ok(b, text);
      b.click();
    };
    const record = () => {
      press('添加');
      row.querySelector('[data-recording]')!.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          code: 'KeyO',
          key: 'o',
          metaKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    };
    record();
    press('取消');
    assert.equal(values.has(field.key), false);
    record();
    press('保存');
    const saved = 'Ctrl+KeyD,Alt+KeyG,Meta+KeyO';
    assert.equal(values.get(field.key), saved);
    press('已启用');
    assert.equal(values.get(field.key), '');
    press('已关闭');
    assert.equal(values.get(field.key), saved);
    const text = '第一行\n“zweite Zeile”\\code';
    press('编辑 Prompt');
    row.querySelector('textarea')!.value = text;
    press('保存 Prompt');
    press('编辑 Prompt');
    assert.equal(row.querySelector('textarea')!.value, text);
  } finally {
    signal.abort();
    await browser.happyDOM.close();
  }
});
