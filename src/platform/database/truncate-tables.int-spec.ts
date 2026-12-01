import { DataSource } from 'typeorm';
import { truncateAllTables } from '../../../test/support/database';
import { validateEnvironment } from '../config/environment';
import { createDatabaseOptions } from './database-options';

describe('truncateAllTables (integration)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = new DataSource(createDatabaseOptions(validateEnvironment(process.env).DATABASE_URL));
    await dataSource.initialize();
    await dataSource.query('CREATE TABLE truncate_probe (id SERIAL PRIMARY KEY, name TEXT NOT NULL)');
  });

  afterAll(async () => {
    await dataSource.query('DROP TABLE IF EXISTS truncate_probe');
    await dataSource.query(`DELETE FROM migrations WHERE name = 'TruncateProbe1'`);
    await dataSource.destroy();
  });

  it('empties every table and restarts their sequences', async () => {
    await dataSource.query(`INSERT INTO truncate_probe (name) VALUES ('a'), ('b')`);

    await truncateAllTables(dataSource);

    await expect(dataSource.query('SELECT count(*)::int AS count FROM truncate_probe')).resolves.toEqual([{ count: 0 }]);
    await dataSource.query(`INSERT INTO truncate_probe (name) VALUES ('c')`);
    await expect(dataSource.query('SELECT id FROM truncate_probe')).resolves.toEqual([{ id: 1 }]);
  });

  it('keeps the migrations table intact', async () => {
    await dataSource.query(`INSERT INTO migrations ("timestamp", name) VALUES (1, 'TruncateProbe1')`);

    await truncateAllTables(dataSource);

    await expect(dataSource.query(`SELECT name FROM migrations WHERE name = 'TruncateProbe1'`)).resolves.toEqual([{ name: 'TruncateProbe1' }]);
  });
});
