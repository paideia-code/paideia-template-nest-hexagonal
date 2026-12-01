import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/** Same image as compose.yaml, so tests and local development run the same PostgreSQL. */
const POSTGRES_IMAGE = 'postgres:18-alpine';
const ROOT_DIR = join(__dirname, '..', '..');

declare global {
  var postgresTestContainer: StartedPostgreSqlContainer | undefined;
}

/**
 * Starts one PostgreSQL container for the whole run and creates its schema with the real migrations,
 * through the same npm script used in development and deployments.
 *
 * Tests reach the database through DATABASE_URL. Integration and e2e suites run with --runInBand,
 * in this same process, so they see the variable set here.
 */
export default async function globalSetup(): Promise<void> {
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  const databaseUrl = container.getConnectionUri();

  try {
    runMigrations(databaseUrl);
  } catch (error) {
    // globalTeardown does not run when globalSetup fails: stop the container here so it is not left running.
    await container.stop();
    throw error;
  }

  process.env.DATABASE_URL = databaseUrl;
  globalThis.postgresTestContainer = container;
}

function runMigrations(databaseUrl: string): void {
  try {
    execSync('npm run migration:run --silent', {
      cwd: ROOT_DIR,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    });
  } catch (error) {
    const output = (error as { stdout?: Buffer; stderr?: Buffer }).stderr?.toString().trim() || (error as { stdout?: Buffer }).stdout?.toString().trim() || String(error);
    throw new Error(`Test database migrations failed:\n${output}`, { cause: error });
  }
}
