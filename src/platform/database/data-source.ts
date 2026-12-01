import { DataSource } from 'typeorm';
import { loadConfig } from '../config/config';
import { databaseOptions } from './database.module';

/** Data source for the TypeORM CLI (npm run migration:*). Reads the same configuration as the service. */
export default new DataSource(databaseOptions(loadConfig().DATABASE_URL));
