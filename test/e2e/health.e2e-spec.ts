import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { POSTGRES_IMAGE } from './setup';

async function createApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
  return app.init();
}

/** specs/platform/health */
describe('GET /health', () => {
  it('responds 200 when the database is available', async () => {
    const app = await createApp();
    try {
      const response = await request(app.getHttpServer()).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok', database: 'up' });
    } finally {
      await app.close();
    }
  });

  it('responds 503 without internal details when the database is down', async () => {
    // A dedicated container, so stopping it does not affect the shared one.
    const container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
    const sharedDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = container.getConnectionUri();
    const app = await createApp().finally(() => {
      process.env.DATABASE_URL = sharedDatabaseUrl;
    });
    try {
      await container.stop();

      const response = await request(app.getHttpServer()).get('/health');

      expect(response.status).toBe(503);
      expect(response.body).toEqual({ status: 'error', database: 'down' });
      expect(response.text).not.toContain(container.getHost());
    } finally {
      await app.close();
    }
  }, 120_000);
});
