import parser from '@typescript-eslint/parser';

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: ['**/*.ts', '**/*.mjs'],
    languageOptions: { parser, sourceType: 'module' },
    rules: {
      'no-debugger': 'error',
      'no-empty': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CatchClause > BlockStatement[body.length=0]',
          message: '处理异常、记录错误或重新抛出。',
        },
      ],
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' },
  },
  // 只有一张对照表，拆开反而难查。
  { files: ['core/en.ts'], rules: { 'max-lines': 'off' } },
];
