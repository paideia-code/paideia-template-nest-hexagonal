import type { DataSource } from 'typeorm';

const MIGRATIONS_TABLE = 'migrations';

/**
 * Empties every table of the public schema, except TypeORM's migrations table, and restarts their sequences.
 * Call it between integration or e2e tests so each test starts from an empty database with the migrated schema.
 */
export async function truncateAllTables(dataSource: DataSource): Promise<void> {
  const tables = await dataSource.query<{ table_name: string }[]>(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> $1`, [
    MIGRATIONS_TABLE,
  ]);
  if (tables.length === 0) {
    return;
  }

  const tableList = tables.map(({ table_name }) => `"public"."${table_name.replaceAll('"', '""')}"`).join(', ');
  await dataSource.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);
}
