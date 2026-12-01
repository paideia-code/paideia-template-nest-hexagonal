import { execFileSync } from 'node:child_process';
import type { INestApplication } from '@nestjs/common';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp } from '../support/app';

interface PoolStats {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
}

/** Connections of the application's pool that are checked out and not available to requests. */
function busyConnectionsOf(app: INestApplication): number {
  const pool = (app.get(DataSource).driver as unknown as { master: PoolStats }).master;
  return pool.totalCount - pool.idleCount + pool.waitingCount;
}

/** specs/platform/health */
describe('GET /health', () => {
  describe('with the database available', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createTestApp();
    });

    afterAll(async () => {
      await app.close();
    });

    it('responds 200 with status ok and the database up', async () => {
      const response = await request(app.getHttpServer()).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok', details: { database: { status: 'up' } } });
    });
  });

  /** These scenarios break the database, so they use a dedicated container instead of the shared one. */
  describe('with the database unavailable', () => {
    let container: StartedPostgreSqlContainer;
    let app: INestApplication<App>;
    let databaseUrl: string;
    let paused = false;

    beforeEach(async () => {
      container = await new PostgreSqlContainer('postgres:18-alpine').start();
      databaseUrl = container.getConnectionUri();
      app = await createTestApp({ databaseUrl });
      // Warm up the connection pool, as a running service would have.
      await request(app.getHttpServer()).get('/health').expect(200);
    }, 120_000);

    afterEach(async () => {
      if (paused) {
        execFileSync('docker', ['unpause', container.getId()]);
        paused = false;
      }
      await app.close();
      await container.stop();
    }, 60_000);

    it('responds 503 with status error and the database down when it does not accept connections', async () => {
      await container.stop();

      const response = await request(app.getHttpServer()).get('/health');

      expect(response.status).toBe(503);
      expect(response.body).toEqual({ status: 'error', details: { database: { status: 'down' } } });
    }, 60_000);

    it('responds 503 in less than 2000 ms when the database accepts the connection but does not answer', async () => {
      execFileSync('docker', ['pause', container.getId()]);
      paused = true;

      const startedAt = Date.now();
      const response = await request(app.getHttpServer()).get('/health');
      const elapsed = Date.now() - startedAt;

      expect(response.status).toBe(503);
      expect(elapsed).toBeLessThan(2000);
      expect(response.body).toEqual({ status: 'error', details: { database: { status: 'down' } } });
    }, 60_000);

    it('does not use up the application connection pool while the database does not answer', async () => {
      execFileSync('docker', ['pause', container.getId()]);
      paused = true;

      for (let probe = 0; probe < 12; probe++) {
        const response = await request(app.getHttpServer()).get('/health');
        expect(response.status).toBe(503);
      }

      expect(busyConnectionsOf(app)).toBe(0);
    }, 120_000);

    it('does not expose the connection URL, hosts or stack traces', async () => {
      await container.stop();

      const response = await request(app.getHttpServer()).get('/health');
      const body = JSON.stringify(response.body);
      const { hostname, port, password, username } = new URL(databaseUrl);

      expect(response.status).toBe(503);
      expect(body).not.toContain(databaseUrl);
      expect(body).not.toContain(password);
      expect(body).not.toContain(username);
      expect(body).not.toContain(hostname);
      expect(body).not.toContain(port);
      expect(body).not.toMatch(/\bat \S+:\d+:\d+/);
    }, 60_000);
  });
});
