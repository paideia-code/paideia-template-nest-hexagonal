// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import boundaries from 'eslint-plugin-boundaries';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Architecture layers (see openspec/config.yaml and the add-service-foundation design, D6).
 *
 * Each element is matched by its full path from the project root. The fixture tree under
 * test/architecture/fixtures mirrors src/ so the layer rules can be tested (test/architecture).
 */
const ARCHITECTURE_ROOTS = ['src', 'test/architecture/fixtures/src'];

const element = (type, subPath, capture = []) => ({
  type,
  pattern: ARCHITECTURE_ROOTS.map((root) => `${root}/${subPath}`),
  partialMatch: false,
  capture,
});

const sameContext = { captured: { context: '{{ from.element.captured.context }}' } };

/** main.ts and app.module.ts wire every layer together: the only files outside the layers, and unrestricted. */
const COMPOSITION_ROOT = ARCHITECTURE_ROOTS.flatMap((root) => [`${root}/main.ts`, `${root}/app.module.ts`]);

export default defineConfig(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'eslint.config.mjs', 'test/architecture/fixtures/**'],
  },
  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['src/**/*.ts', 'test/architecture/fixtures/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: { alwaysTryTypes: true, project: './tsconfig.json' },
      },
      'boundaries/elements': [
        element('domain', 'modules/*/domain', ['context']),
        element('application', 'modules/*/application', ['context']),
        element('infrastructure', 'modules/*/infrastructure', ['context']),
        element('shared', 'shared'),
        element('platform', 'platform'),
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkAllOrigins: true,
          policies: [
            // Infrastructure code may use any npm package or Node.js built-in.
            {
              from: { element: { types: ['infrastructure', 'platform'] } },
              allow: { to: { module: { origin: ['external', 'core'] } } },
            },

            // domain: only its own context's domain and the shared kernel. No packages at all.
            {
              from: { element: { type: 'domain' } },
              allow: [{ to: { element: { type: 'domain', ...sameContext } } }, { to: { element: { type: 'shared' } } }],
            },

            // application: its own context's domain and application, and the shared kernel. No packages at all.
            {
              from: { element: { type: 'application' } },
              allow: [{ to: { element: { types: ['domain', 'application'], ...sameContext } } }, { to: { element: { type: 'shared' } } }],
            },

            // infrastructure: the three layers of its own context, the shared kernel and platform.
            {
              from: { element: { type: 'infrastructure' } },
              allow: [{ to: { element: { types: ['domain', 'application', 'infrastructure'], ...sameContext } } }, { to: { element: { types: ['shared', 'platform'] } } }],
            },

            // shared kernel: only itself. No packages at all.
            { from: { element: { type: 'shared' } }, allow: { to: { element: { type: 'shared' } } } },

            // platform: itself and the shared kernel, never a bounded context.
            { from: { element: { type: 'platform' } }, allow: { to: { element: { types: ['platform', 'shared'] } } } },
          ],
        },
      ],
    },
  },
  {
    // Layer code may only import files that belong to a layer: boundaries/dependencies does not check imports
    // of unclassified local files (src/main.ts, src/utils/...). Tests are exempt so they can use test/support.
    files: ARCHITECTURE_ROOTS.flatMap((root) => ['modules', 'shared', 'platform'].map((layer) => `${root}/${layer}/**/*.ts`)),
    ignores: ['**/*.spec.ts', '**/*.int-spec.ts', '**/*.e2e-spec.ts'],
    plugins: { boundaries },
    rules: {
      'boundaries/no-unknown-dependencies': 'error',
    },
  },
  {
    // Every file belongs to a layer, except the composition root. boundaries/dependencies does not check files
    // outside the layers, so an unclassified file (src/utils/x.ts, src/modules/<ctx>/x.module.ts) would be unrestricted.
    files: ARCHITECTURE_ROOTS.map((root) => `${root}/**/*.ts`),
    ignores: COMPOSITION_ROOT,
    plugins: { boundaries },
    rules: {
      'boundaries/no-unknown-files': 'error',
    },
  },
  eslintConfigPrettier,
);
