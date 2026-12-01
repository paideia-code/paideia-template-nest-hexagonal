import { join, relative, sep } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';
import { CONFIG, type Config } from '../config/config';

/**
 * src/ when running TypeScript sources (CLI, tests), dist/ when running the compiled service.
 * Relative to the working directory: on Windows, TypeORM's glob breaks an absolute pattern whose drive letter
 * differs in case from the working directory's (C: vs c:). Globs need forward slashes.
 */
const SOURCE_ROOT =
  relative(process.cwd(), join(__dirname, '..', '..'))
    .split(sep)
    .join('/') || '.';
const EXTENSION = __filename.endsWith('.ts') ? 'ts' : 'js';

/**
 * Options of the TypeORM CLI (data-source.ts) and of the e2e setup, which find entities and migrations by glob.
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

/**
 * The service does not load entities by glob: each bounded context registers its own with
 * TypeOrmModule.forFeature([...]) and autoLoadEntities collects them. Loading by glob would import a second copy
 * of each class under Jest, which TypeORM would not recognize ("No metadata for ... was found").
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [CONFIG],
      useFactory: (config: Config) => ({ ...databaseOptions(config.DATABASE_URL), entities: [], autoLoadEntities: true }),
    }),
  ],
})
export class DatabaseModule {}
