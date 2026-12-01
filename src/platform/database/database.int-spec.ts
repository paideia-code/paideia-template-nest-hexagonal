import { DataSource } from 'typeorm';
import { validateEnvironment } from '../config/environment';
import { createDatabaseOptions } from './database-options';

describe('database (integration)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = new DataSource(createDatabaseOptions(validateEnvironment(process.env).DATABASE_URL));
    await dataSource.initialize();
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  it('connects to the test database', async () => {
    await expect(dataSource.query('SELECT 1 AS ok')).resolves.toEqual([{ ok: 1 }]);
  });

  it('has the schema created by running the real migrations', async () => {
    const tables = await dataSource.query<{ table_name: string }[]>(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`);

    expect(tables.map(({ table_name }) => table_name)).toContain('migrations');
  });
});
