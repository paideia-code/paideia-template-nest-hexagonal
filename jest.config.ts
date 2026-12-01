import type { Config } from 'jest';

type ProjectConfig = NonNullable<Config['projects']>[number] & object;

const base = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  testEnvironment: 'node',
} satisfies ProjectConfig;

/**
 * Test levels (see README, "Tests"):
 * - unit:        no database. Unit tests next to the code, architecture rules and process startup tests.
 * - integration: adapters against a real PostgreSQL started with Testcontainers.
 * - e2e:         the REST API against a real PostgreSQL started with Testcontainers.
 *
 * integration and e2e share one container per run, so their scripts use --runInBand.
 */
const config: Config = {
  projects: [
    {
      ...base,
      displayName: 'unit',
      roots: ['<rootDir>/src', '<rootDir>/test/architecture', '<rootDir>/test/process'],
      testRegex: '.*\\.spec\\.ts$',
      testPathIgnorePatterns: ['/node_modules/', '/test/architecture/fixtures/'],
    },
    {
      ...base,
      displayName: 'integration',
      roots: ['<rootDir>/src'],
      testRegex: '.*\\.int-spec\\.ts$',
      globalSetup: '<rootDir>/test/support/global-setup.ts',
      globalTeardown: '<rootDir>/test/support/global-teardown.ts',
    },
    {
      ...base,
      displayName: 'e2e',
      roots: ['<rootDir>/test/e2e'],
      testRegex: '.*\\.e2e-spec\\.ts$',
      globalSetup: '<rootDir>/test/support/global-setup.ts',
      globalTeardown: '<rootDir>/test/support/global-teardown.ts',
    },
  ],
};

export default config;
