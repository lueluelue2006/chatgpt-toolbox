import assert from 'node:assert/strict';
import test from 'node:test';
import { createJournal } from './journal.ts';

test('先成功后失败，体检反映最近一次，历史仍可复查', () => {
  let clock = 0;
  const journal = createJournal(
    () => undefined,
    () => ++clock,
  );
  journal.diagnose('模型', '站点适配', null, '待打开菜单');
  journal.diagnose('模型', '站点适配', true, '读到档位');
  journal.diagnose('模型', '站点适配', true, '读到档位');
  journal.diagnose('模型', '站点适配', false, '档位字段消失');
  assert.deepEqual(
    journal.log().map((row) => row.ok),
    [false, true, null],
  );
  assert.equal(journal.diagnostics()[0]?.ok, false);
  for (let i = 0; i < 105; i++) journal.report('另一个功能', '界面', String(i));
  assert.equal(journal.diagnostics()[0]?.message, '档位字段消失');
  assert.ok(journal.log().length < 105);
});
