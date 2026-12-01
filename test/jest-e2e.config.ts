import type { Config } from 'jest';

/** E2E tests (npm run test:e2e): the REST API against a PostgreSQL container started once per run. */
const config: Config = {
  rootDir: 'e2e',
  testMatch: ['**/*.e2e-spec.ts'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  testEnvironment: 'node',
  globalSetup: '<rootDir>/setup.ts',
  globalTeardown: '<rootDir>/teardown.ts',
};

export default config;
