import assert from 'node:assert/strict';
import test from 'node:test';
import { checkSource } from './architecture.ts';

test('发送功能可以使用站点适配器和本功能的文件', () => {
  const source = [
    "import { composer } from '../../site/page.ts';",
    "export type { SendState } from './state.ts';",
    "const seen = 'GM_setValue'; // GM_getValue 仅是说明文字",
  ].join('\n');
  assert.deepEqual(checkSource('features/sending/index.ts', source), []);
});

test('重新导出以及延迟或类型导入仍遵守功能边界，报错指出行号', () => {
  const code = [
    "export * from '../reading/hold.ts';",
    "const view = import('../reading/view.ts');",
    "type Quote = import('../reading/quote.ts').Quote;",
  ].join('\n');
  const errors = checkSource('features/sending/index.ts', code);
  assert.equal(errors.length, 3);
  for (const [i, message] of errors.entries()) {
    assert.ok(message.startsWith(`features/sending/index.ts:${i + 1} `));
    assert.match(message, /另一个功能/);
  }
});

test('测试和入口同样不能导入项目目录以外的源码', () => {
  assert.match(checkSource('main.ts', "import '../outside.ts';")[0]!, /toolbox\/ 之外/);
  assert.match(
    checkSource('features/reading/hold.test.ts', "import '../../../outside.ts';")[0]!,
    /toolbox\/ 之外/,
  );
  assert.match(checkSource('build/tool.ts', "import 'file:///outside.ts';")[0]!, /toolbox\/ 内/);
});

test('基础层保持独立，面板和启动的依赖只沿一个方向', () => {
  assert.match(
    checkSource('storage/read.ts', "import '../features/usage/index.ts';")[0]!,
    /storage 层不能/,
  );
  assert.match(checkSource('site/page.ts', "import '../core/start.ts';")[0]!, /启动入口/);
  assert.match(
    checkSource('panel/model.ts', "import '../features/reading/index.ts';")[0]!,
    /panel 层不能/,
  );
  assert.deepEqual(checkSource('core/start.ts', "import '../panel/panel.ts';"), []);
  assert.match(checkSource('core/cache.ts', "import '../build/architecture.ts';")[0]!, /构建工具/);
});

test('油猴 API 只能由 core/gm 提供，行为测试可以模拟运行环境', () => {
  for (const code of ['GM_getValue("k");', 'globalThis["GM_setValue"]("k", 1);']) {
    assert.match(checkSource('features/sending/index.ts', code)[0]!, /core\/gm\.ts/);
    assert.deepEqual(checkSource('core/gm.ts', code), []);
    assert.deepEqual(checkSource('core/gm.test.ts', code), []);
  }
});
