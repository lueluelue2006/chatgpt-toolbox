import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const dependencies: Record<string, readonly string[]> = {
  core: ['core'],
  storage: ['core', 'storage'],
  site: ['core', 'site'],
  panel: ['core', 'site', 'storage', 'panel'],
  features: ['core', 'site', 'storage', 'features'],
};

const isTest = (file: string) => /(?:\.test\.[cm]?[jt]sx?$|^(?:test|tests|testing)\/)/.test(file);
const isTool = (file: string) => file.startsWith('build/');
const isEntry = (file: string) => file === 'main.ts' || file === 'core/start.ts';

function dependencyError(file: string, specifier: string): string | undefined {
  if (/^(?:\/|[a-z]:[\\/]|file:)/i.test(specifier)) {
    return '源码依赖须留在 toolbox/ 内，使用相对路径引用';
  }
  if (!specifier.startsWith('.')) return;
  const target = posix.join(posix.dirname(file), specifier);
  if (target === '..' || target.startsWith('../')) return '相对路径指向 toolbox/ 之外';
  if (isTool(file) || isTest(file)) return;
  if (isTool(target) || isTest(target)) return '浏览器代码不能依赖测试或构建工具';
  if (isEntry(file)) return;
  if (isEntry(target)) return '启动入口只用于组装应用';

  const [from = '', feature] = file.split('/');
  const [to = '', otherFeature] = target.split('/');
  if (from === 'features' && to === 'features' && feature !== otherFeature) {
    return '功能之间通过公共接口协作，不能直接导入另一个功能';
  }
  if (!dependencies[from]?.includes(to)) return `${from} 层不能引用 ${to} 层`;
}

function importedPath(node: ts.Node): ts.Node | undefined {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier;
  if (ts.isExternalModuleReference(node)) return node.expression;
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
    return node.argument.literal;
  if (!ts.isCallExpression(node)) return;
  const callee = node.expression;
  if (
    callee.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(callee) && callee.text === 'require')
  ) {
    return node.arguments[0];
  }
}

/** 从语法树识别依赖，包含仅类型导入、重新导出和延迟导入。 */
export function checkSource(file: string, source: string): string[] {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  const errors: string[] = [];
  const checkGm =
    !isTool(file) && !isTest(file) && file !== 'core/gm.ts' && !file.endsWith('.d.ts');

  function report(node: ts.Node, message: string) {
    const { line } = tree.getLineAndCharacterOfPosition(node.getStart(tree));
    errors.push(`${file}:${line + 1} ${message}`);
  }

  function visit(node: ts.Node) {
    const path = importedPath(node);
    if (path && ts.isStringLiteralLike(path)) {
      const message = dependencyError(file, path.text);
      if (message) report(path, `${message}（${path.text}）`);
    } else if (path && !isTool(file) && !isTest(file)) {
      report(path, '浏览器模块的依赖路径需要可静态检查');
    }
    if (checkGm && ts.isIdentifier(node) && /^GM_\w+$/.test(node.text)) {
      report(node, `请通过 core/gm.ts 使用油猴接口 ${node.text}`);
    }
    if (
      checkGm &&
      ts.isElementAccessExpression(node) &&
      ts.isStringLiteralLike(node.argumentExpression) &&
      /^GM_\w+$/.test(node.argumentExpression.text)
    ) {
      report(node, `请通过 core/gm.ts 使用油猴接口 ${node.argumentExpression.text}`);
    }
    ts.forEachChild(node, visit);
  }

  visit(tree);
  return errors;
}

function checkDirectory(root: string, folder = ''): string[] {
  const errors: string[] = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'dist' || entry.name === 'node_modules')
      continue;
    const file = posix.join(folder, entry.name);
    if (entry.isSymbolicLink()) {
      // 打包器会解析符号链接。先核对实际去向，避免构建经项目内的别名读到项目以外的代码。
      try {
        const physical = relative(root, realpathSync(join(root, file)))
          .split(sep)
          .join('/');
        const specifier = './' + posix.relative(posix.dirname(file), physical);
        const message = dependencyError(file, specifier);
        if (message) errors.push(`${file} 符号链接：${message}`);
      } catch {
        errors.push(`${file} 的符号链接无法解析`);
      }
    }
    if (entry.isDirectory()) errors.push(...checkDirectory(root, file));
    if (entry.isFile() && /\.[cm]?[jt]sx?$/.test(file)) {
      errors.push(...checkSource(file, readFileSync(join(root, file), 'utf8')));
    }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = checkDirectory(realpathSync(fileURLToPath(new URL('../', import.meta.url))));
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('Toolbox 模块依赖与油猴接口检查通过。');
  }
}
