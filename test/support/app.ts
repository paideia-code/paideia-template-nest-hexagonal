import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';

export interface TestAppOptions {
  /** Database to use instead of the test database (DATABASE_URL set by global-setup.ts). */
  databaseUrl?: string;
  /** Extra controllers that only exist in the test, to exercise cross-cutting behavior. */
  controllers?: Type[];
}

/** Creates and initializes the whole application, as src/main.ts does, without listening on a port. */
export async function createTestApp({ databaseUrl, controllers = [] }: TestAppOptions = {}): Promise<INestApplication<App>> {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  if (databaseUrl !== undefined) {
    process.env.DATABASE_URL = databaseUrl;
  }

  try {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule], controllers }).compile();
    const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
    await app.init();
    return app;
  } finally {
    process.env.DATABASE_URL = originalDatabaseUrl;
  }
}
