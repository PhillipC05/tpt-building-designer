import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: ['node_modules/**', 'public/dist/**', 'output/**', 'examples/output/**', 'docs/archive/history/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.node },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  {
    // Browser-side code in the GUI modules and the GUI itself
    files: ['src/modules/**/*.js', 'public/**/*.js', 'tests/e2e/**/*.mjs'],
    languageOptions: { globals: { ...globals.browser } },
  },
];
