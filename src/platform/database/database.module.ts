import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';
import { CONFIG, type Config } from '../config/config';

/** src/ when running TypeScript sources (CLI, tests), dist/ when running the compiled service. Globs need forward slashes. */
const SOURCE_ROOT = join(__dirname, '..', '..').replaceAll('\\', '/');
const EXTENSION = __filename.endsWith('.ts') ? 'ts' : 'js';

/**
 * Options shared by the service and the TypeORM CLI (data-source.ts).
 * The schema only changes through migrations (npm run migration:run): never synchronized, never migrated on startup.
 */
export function databaseOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    synchronize: false,
    migrationsRun: false,
    extra: { connectionTimeoutMillis: 5000 },
    entities: [`${SOURCE_ROOT}/**/*.orm-entity.${EXTENSION}`],
    migrations: [`${SOURCE_ROOT}/platform/database/migrations/*.${EXTENSION}`],
  };
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [CONFIG],
      useFactory: (config: Config) => databaseOptions(config.DATABASE_URL),
    }),
  ],
})
export class DatabaseModule {}
