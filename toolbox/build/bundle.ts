import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { artifactName, header, project, version, type Variant } from './userscript.ts';

async function compile(variant: Variant) {
  const filename = artifactName(variant);
  const result = await build({
    absWorkingDir: project,
    entryPoints: ['main.ts'],
    outfile: join('dist', filename),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2023',
    charset: 'utf8',
    loader: { '.css': 'text', '.woff2': 'base64' },
    define: {
      __TOOLBOX_DEV__: JSON.stringify(variant === 'dev'),
      __TOOLBOX_VERSION__: JSON.stringify(version),
    },
    banner: { js: header(variant) },
    legalComments: 'none',
    write: false,
  });
  return { filename, contents: result.outputFiles[0].contents };
}

const [requested, ...extra] = process.argv.slice(2);
if (extra.length || (requested !== undefined && requested !== 'dev' && requested !== 'release')) {
  throw new Error('用法：node build/bundle.ts [dev|release]');
}
const variants: Variant[] = requested === undefined ? ['dev', 'release'] : [requested];
const bundles = await Promise.all(variants.map(compile));
const destination = join(project, 'dist');
await mkdir(destination, { recursive: true });
for (const { filename, contents } of bundles) {
  // 同一产物有时会被正在刷新的标签页读取，全部写完才替换可见文件。
  const temporary = join(destination, `.${filename}.${randomUUID()}.tmp`);
  await writeFile(temporary, contents, { flag: 'wx' });
  await rename(temporary, join(destination, filename));
  console.log(`dist/${filename}  v${version}  ${Math.ceil(contents.byteLength / 1024)} KiB`);
}
