import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { courses, createApp } from './app';
import { POSTGRES_IMAGE } from './setup';

/** specs/platform/http-errors */
describe('HTTP errors', () => {
  it('answers 400 naming every field with the wrong shape', async () => {
    const app = await createApp();
    try {
      const response = await courses(app).http().post('/courses').send({ title: 42 });

      expect(response.status).toBe(400);
      const { message } = response.body as { message: string[] };
      expect(message).toEqual([expect.stringMatching(/^title: /), expect.stringMatching(/^price: /)]);
    } finally {
      await app.close();
    }
  });

  it('answers 422 describing the broken business rule', async () => {
    const app = await createApp();
    try {
      const api = courses(app);
      const { id } = await api.draft();

      const response = await api.http().post(`/courses/${id}/publish`);

      expect(response.status).toBe(422);
      expect(response.body).toMatchObject({ statusCode: 422, error: 'Unprocessable Entity' });
      expect((response.body as { message: string }).message).toContain('has no lessons');
    } finally {
      await app.close();
    }
  });

  it('answers 404 naming the missing resource', async () => {
    const app = await createApp();
    try {
      const response = await courses(app).http().get('/courses/00000000-0000-4000-8000-000000000000');

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ statusCode: 404, error: 'Not Found' });
      expect((response.body as { message: string }).message).toContain('Course');
    } finally {
      await app.close();
    }
  });

  it('answers 500 without internal details when the database stops answering', async () => {
    // A dedicated container, so stopping it does not affect the shared one.
    const container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
    const sharedDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = container.getConnectionUri();
    const app = await createApp().finally(() => {
      process.env.DATABASE_URL = sharedDatabaseUrl;
    });
    try {
      await container.stop();

      const response = await courses(app).http().get('/courses');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ statusCode: 500, message: 'Internal server error' });
    } finally {
      await app.close();
    }
  }, 120_000);
});
