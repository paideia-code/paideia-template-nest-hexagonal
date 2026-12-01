// INVALID: application must not depend on TypeORM.
import { DataSource } from 'typeorm';

export const value = DataSource;
