import type { DataSourceOptions } from 'typeorm';

/** Name of the TypeORM data source used only by the health check. */
export const HEALTH_DATA_SOURCE = 'health';

/** Limit for connecting and for the ping query, below the 1500 ms of each dependency check. */
const HEALTH_QUERY_TIMEOUT_MS = 1000;

/**
 * A dedicated single-connection pool for the health check, so probes never take connections from the
 * application's pool: when the database stops answering, a timed-out ping keeps its connection busy, and
 * repeated probes would otherwise use up the pool and leave every request waiting.
 */
export function createHealthDataSourceOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    synchronize: false,
    migrationsRun: false,
    extra: { max: 1, connectionTimeoutMillis: HEALTH_QUERY_TIMEOUT_MS, query_timeout: HEALTH_QUERY_TIMEOUT_MS },
  };
}
