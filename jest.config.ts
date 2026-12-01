import type { Config } from 'jest';

/** Unit tests (npm test): next to the code, without a database. E2E tests use test/jest-e2e.config.ts. */
const config: Config = {
  rootDir: 'src',
  testMatch: ['**/*.spec.ts'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  testEnvironment: 'node',
};

export default config;
