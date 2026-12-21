// 安装链接和仓库下载入口仍会引用根目录的发布文件。仅在 release 全部通过后替换它。
import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const built = new URL('../dist/toolbox.user.js', import.meta.url);
const folder = new URL('../../dist/', import.meta.url);
const staging = new URL(`.toolbox-${randomUUID()}.tmp`, folder);
const published = new URL('chatgpt-toolbox.user.js', folder);
await mkdir(fileURLToPath(folder), { recursive: true });
await copyFile(fileURLToPath(built), fileURLToPath(staging));
await rename(fileURLToPath(staging), fileURLToPath(published));
console.log('已生成 dist/chatgpt-toolbox.user.js');
