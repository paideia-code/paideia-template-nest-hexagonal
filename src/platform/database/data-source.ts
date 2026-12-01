import { DataSource } from 'typeorm';
import { loadEnvironment } from '../config/load-environment';
import { createDatabaseOptions } from './database-options';

/**
 * Data source used by the TypeORM CLI (npm run migration:*), outside NestJS.
 * It reads the same configuration as the service, including the .env file.
 */
export default new DataSource(createDatabaseOptions(loadEnvironment().DATABASE_URL));
