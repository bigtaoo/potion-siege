// Correctness only (docs/plan-2026-12.md, S00): the errors `tsc --strict` lets through. No style
// rules and no formatter; line width has its own baselined check (scripts/checkLineWidth.mjs).
// `npm run lint`, part of `npm run check`.
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const unused = ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }];

export default defineConfig(
  { ignores: ['**/node_modules/**', 'dist*/**', 'ios/**', 'android/**', 'coverage/**', 'reports/**', '.stryker-tmp/**', 'public/**', 'ref/**', '.claude/**', 'maps/**', 'server/runCheck.mjs'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    // type-aware: the files tsconfig.json covers
    files: ['src/**/*.ts', 'scripts/**/*.ts', 'scripts/**/*.d.mts', 'server/**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      // a switch that lists some cases on purpose says so with a default
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
      '@typescript-eslint/no-unused-vars': unused,
    },
  },
  {
    // plain JavaScript (scripts/*.mjs, the vite configs): no types, so only unused names
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: { 'no-unused-vars': unused },
  },
);
