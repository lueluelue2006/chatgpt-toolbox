import assert from 'node:assert/strict';
import test from 'node:test';
import { Window } from 'happy-dom';
import { chordLabel, matchesShortcut, normalizeShortcuts, parseChordLabel } from './shortcuts.ts';

test('按统一顺序保存修饰键，保留别名、停用和拼写校验', () => {
  assert.equal(
    normalizeShortcuts('Meta+Shift+Enter, ctrl+z,Ctrl+KeyZ'),
    'Shift+Meta+Enter,Ctrl+KeyZ',
  );
  assert.equal(normalizeShortcuts(''), '');
  assert.equal(normalizeShortcuts('Ctrl+ControlLeft'), null);
  assert.equal(normalizeShortcuts('Ctrl+Ctrl+KeyZ'), null);
  assert.equal(normalizeShortcuts('Meta+不存在'), null);
});

test('给人看的写法都能读回同一个组合', () => {
  for (const chord of [
    'Meta+KeyI',
    'Ctrl+Alt+Shift+Meta+Digit1',
    'Alt+Numpad1',
    'Meta+ArrowUp',
    'Shift+Escape',
    'Meta+Minus',
    'Meta+Equal',
    'Tab',
    'F5',
  ])
    assert.equal(parseChordLabel(chordLabel(chord)), chord, chordLabel(chord));
  assert.equal(parseChordLabel('⌘I, ⌥1'), 'Meta+KeyI,Alt+Digit1');
  assert.equal(parseChordLabel('⌘↑'), 'Meta+ArrowUp');
});

test('窗口捕获按键时尊重工具箱编辑器和输入法组字', () => {
  const win = new Window();
  const doc = win.document;
  const holder = doc.createElement('div');
  holder.setAttribute('data-toolbox-ui', '');
  const root = holder.attachShadow({ mode: 'open' });
  const input = doc.createElement('input');
  root.append(input);
  doc.body.append(holder);
  const results: boolean[] = [];
  win.addEventListener(
    'keydown',
    (event) => {
      results.push(matchesShortcut(event as unknown as KeyboardEvent, 'Meta+KeyU,Ctrl+KeyZ'));
    },
    { capture: true },
  );
  const press = () =>
    new win.KeyboardEvent('keydown', {
      code: 'KeyZ',
      ctrlKey: true,
      bubbles: true,
      composed: true,
    });
  input.dispatchEvent(press());
  doc.body.dispatchEvent(press());
  doc.body.dispatchEvent(
    new win.KeyboardEvent('keydown', {
      code: 'KeyZ',
      ctrlKey: true,
      bubbles: true,
      isComposing: true,
    }),
  );
  assert.deepEqual(results, [false, true, false]);
});
