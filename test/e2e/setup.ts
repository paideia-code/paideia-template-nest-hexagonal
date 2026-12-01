import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../../src/platform/database/database.module';

/** Same image as compose.yaml. */
export const POSTGRES_IMAGE = 'postgres:18-alpine';

declare global {
  var postgresContainer: StartedPostgreSqlContainer | undefined;
}

/** Starts PostgreSQL, applies the real migrations and exposes it to the tests through DATABASE_URL. */
export default async function setup(): Promise<void> {
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  globalThis.postgresContainer = container;
  process.env.DATABASE_URL = container.getConnectionUri();

  const dataSource = await new DataSource(databaseOptions(process.env.DATABASE_URL)).initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}
