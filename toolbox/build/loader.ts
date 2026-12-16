import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { artifactName, header, project } from './userscript.ts';

const args = process.argv.slice(2);
if (
  args.some((flag) => flag !== '--repository' && flag !== '--dev') ||
  new Set(args).size !== args.length
) {
  throw new Error('用法：node build/loader.ts [--repository] [--dev]');
}

const variant = args.includes('--dev') ? 'dev' : 'release';
// 仓库里的用户始终加载 Git 跟踪的正式文件，切换已发布标签也会同步脚本。
// 独立复制出的 toolbox 目录和开发版则读取本目录自己的构建产物。
const bundle = pathToFileURL(
  args.includes('--repository') && variant === 'release'
    ? join(project, '..', 'dist', 'chatgpt-toolbox.user.js')
    : join(project, 'dist', artifactName(variant)),
);
process.stdout.write(header(variant, bundle) + '\n');
