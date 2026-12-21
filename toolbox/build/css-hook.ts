import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// 浏览器包里的 CSS 是字符串；Node 测试导入同一组件时，也应拿到完整样式文本。
registerHooks({
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.endsWith('.css')) {
      const css = readFileSync(new URL(url), 'utf8');
      return {
        format: 'module',
        source: `export default ${JSON.stringify(css)};`,
        shortCircuit: true,
      };
    }
    // 字体在浏览器包里是 base64 文本，这里和打包器保持一致。
    if (url.startsWith('file:') && url.endsWith('.woff2')) {
      const base64 = readFileSync(new URL(url)).toString('base64');
      return { format: 'module', source: `export default "${base64}";`, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
