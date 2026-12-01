// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import boundaries from 'eslint-plugin-boundaries';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const sameContext = { captured: { context: '{{ from.element.captured.context }}' } };

export default defineConfig(
  { ignores: ['dist/**', 'coverage/**', 'eslint.config.mjs'] },
  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // Layer rules (see openspec/config.yaml, "Arquitectura").
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.json' } },
      'boundaries/elements': [
        { type: 'domain', pattern: 'src/modules/*/domain', capture: ['context'] },
        { type: 'application', pattern: 'src/modules/*/application', capture: ['context'] },
        { type: 'infrastructure', pattern: 'src/modules/*/infrastructure', capture: ['context'] },
        { type: 'shared', pattern: 'src/shared' },
        { type: 'platform', pattern: 'src/platform' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkAllOrigins: true,
          policies: [
            // Only infrastructure and platform may use npm packages and Node.js built-ins.
            { from: { element: { types: ['infrastructure', 'platform'] } }, allow: { to: { module: { origin: ['external', 'core'] } } } },
            { from: { element: { type: 'domain' } }, allow: [{ to: { element: { type: 'domain', ...sameContext } } }, { to: { element: { type: 'shared' } } }] },
            { from: { element: { type: 'application' } }, allow: [{ to: { element: { types: ['domain', 'application'], ...sameContext } } }, { to: { element: { type: 'shared' } } }] },
            {
              from: { element: { type: 'infrastructure' } },
              allow: [{ to: { element: { types: ['domain', 'application', 'infrastructure'], ...sameContext } } }, { to: { element: { types: ['shared', 'platform'] } } }],
            },
            { from: { element: { type: 'shared' } }, allow: { to: { element: { type: 'shared' } } } },
            { from: { element: { type: 'platform' } }, allow: { to: { element: { types: ['platform', 'shared'] } } } },
          ],
        },
      ],
    },
  },
  eslintConfigPrettier,
);
