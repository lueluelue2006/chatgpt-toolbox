import { fileURLToPath } from 'node:url';
import manifest from '../package.json' with { type: 'json' };

export type Variant = 'dev' | 'release';
export const project = fileURLToPath(new URL('../', import.meta.url));
export const version = manifest.version;

const grants = [
  'unsafeWindow',
  'GM_getValue',
  'GM_setValue',
  'GM_openInTab',
  'GM_addValueChangeListener',
  'GM_removeValueChangeListener',
  'GM_registerMenuCommand',
  'GM_unregisterMenuCommand',
  'GM_xmlhttpRequest',
];

export function artifactName(variant: Variant): string {
  return variant === 'dev' ? 'toolbox.dev.user.js' : 'toolbox.user.js';
}

/** 加载器自己声明授权，油猴不会从 @require 文件继承其元数据。 */
export function header(variant: Variant, requireFile?: URL): string {
  const name = variant === 'dev' ? 'ChatGPT 工具箱 · 开发版' : 'ChatGPT 工具箱';
  return [
    '// ==UserScript==',
    `// @name         ${name}`,
    '// @namespace    local.gptweb.toolbox.rewrite',
    `// @version      ${version}`,
    '// @description  ChatGPT 网页工具箱，支持从 X 拖入公开图片。',
    '// @description:en  Message queue, model shortcuts, reading lock and more for ChatGPT.',
    '// @match        https://chatgpt.com/*',
    '// @match        https://x.com/*',
    '// @match        https://www.youtube.com/embed/*',
    '// @match        https://www.youtube-nocookie.com/embed/*',
    '// @run-at       document-start',
    ...grants.map((grant) => `// @grant        ${grant}`),
    '// @connect      pbs.twimg.com',
    ...(requireFile ? [`// @require      ${requireFile.href}`] : []),
    '// ==/UserScript==',
  ].join('\n');
}
