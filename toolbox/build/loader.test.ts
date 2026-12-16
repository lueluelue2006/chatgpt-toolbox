import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { artifactName, header, project } from './userscript.ts';

test('仓库的正式加载器指向随 Git 版本保存的交付文件', () => {
  const actual = execFileSync(
    process.execPath,
    [join(project, 'build/loader.ts'), '--repository'],
    { encoding: 'utf8' },
  );
  const published = pathToFileURL(join(project, '..', 'dist', 'chatgpt-toolbox.user.js'));
  assert.ok(
    actual
      .split('\n')
      .some((line) => line.startsWith('// @require') && line.endsWith(' ' + published.href)),
  );
});

for (const variant of ['dev', 'release'] as const) {
  test(`${variant} 加载器可直接粘贴，并向油猴声明与产物相同的权限`, () => {
    const output = execFileSync(
      process.execPath,
      [join(project, 'build/loader.ts'), ...(variant === 'dev' ? ['--dev'] : [])],
      { encoding: 'utf8' },
    );
    const url = pathToFileURL(join(project, 'dist', artifactName(variant)));
    const lines = output.trimEnd().split('\n');
    assert.equal(lines[0], '// ==UserScript==');
    assert.equal(lines.at(-1), '// ==/UserScript==');
    assert.deepEqual(
      lines.filter((line) => line.startsWith('// @match')).map((line) => line.split(/\s+/).at(-1)),
      [
        'https://chatgpt.com/*',
        'https://x.com/*',
        'https://www.youtube.com/embed/*',
        'https://www.youtube-nocookie.com/embed/*',
      ],
    );
    assert.ok(!lines.some((line) => line.includes('@noframes')));
    // 本机路径可能含空格与非 ASCII 字符，输出须与可由浏览器解析的文件 URL 一致。
    const includes = lines.filter((line) => /^\/\/\s+@require\s+/.test(line));
    assert.equal(includes.length, 1);
    assert.ok(includes[0].trimEnd().endsWith(' ' + url.href));
    assert.equal(lines.filter((line) => !includes.includes(line)).join('\n'), header(variant));
  });
}
