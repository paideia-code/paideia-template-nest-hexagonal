import { join, sep } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

/** src/ when running TypeScript sources (CLI, tests), dist/ when running the compiled service. */
const SOURCE_ROOT = join(__dirname, '..', '..');
const EXTENSION = __filename.endsWith('.ts') ? 'ts' : 'js';

const fromSourceRoot = (pattern: string): string => join(SOURCE_ROOT, pattern).split(sep).join('/');

/**
 * Connection options shared by the service and the TypeORM CLI (data-source.ts), so both always agree.
 *
 * Each bounded context owns its persistence entities and migrations, found by convention:
 * - entities:   src/modules/<context>/infrastructure/**\/*.orm-entity.ts
 * - migrations: src/modules/<context>/infrastructure/persistence/migrations/*.ts
 * Cross-cutting migrations live in src/platform/database/migrations/.
 *
 * The schema is never synchronized automatically and migrations never run on startup:
 * running them is an explicit step (npm run migration:run).
 *
 * Waiting for a pooled connection is bounded, so requests fail instead of hanging when the database does not answer.
 * There is no global query timeout: legitimate long queries and migrations must not be cut.
 */
export function createDatabaseOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    synchronize: false,
    migrationsRun: false,
    extra: { connectionTimeoutMillis: 5000 },
    entities: [fromSourceRoot(`modules/*/infrastructure/**/*.orm-entity.${EXTENSION}`)],
    migrations: [fromSourceRoot(`modules/*/infrastructure/persistence/migrations/*.${EXTENSION}`), fromSourceRoot(`platform/database/migrations/*.${EXTENSION}`)],
  };
}
