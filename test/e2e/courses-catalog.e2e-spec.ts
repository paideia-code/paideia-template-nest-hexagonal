import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { type CourseBody, courses, createApp } from './app';

/** specs/courses/catalog */
describe('courses: catalog', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof courses>;

  beforeAll(async () => {
    app = await createApp();
    api = courses(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /courses/:id', () => {
    it('returns the course with its syllabus in the order it was built', async () => {
      const { id } = await api.draft();
      const first = (await api.withSection(id, 'Fundamentos')).sections[0].id;
      await api.withLesson(id, first, 'Lección 1');
      await api.withLesson(id, first, 'Lección 2');
      await api.withSection(id, 'Agregados');

      const response = await api.http().get(`/courses/${id}`);

      expect(response.status).toBe(200);
      const body = response.body as CourseBody;
      expect(body).toMatchObject({ id, title: 'Introducción a DDD', description: '', price: { amount: 19.99, currency: 'USD' }, status: 'DRAFT' });
      expect(body.sections.map((section) => [section.title, section.lessons.map((lesson) => lesson.title)])).toEqual([
        ['Fundamentos', ['Lección 1', 'Lección 2']],
        ['Agregados', []],
      ]);
    });

    it('answers 404 for an unknown id', async () => {
      expect((await api.http().get('/courses/00000000-0000-4000-8000-000000000000')).status).toBe(404);
    });

    it('answers 404 for an id that is not a UUID', async () => {
      expect((await api.http().get('/courses/not-a-uuid')).status).toBe(404);
    });
  });

  describe('GET /courses', () => {
    it('lists only the courses in the requested status', async () => {
      const draft = await api.draft();
      const published = await api.published();

      const response = await api.http().get('/courses?status=PUBLISHED');

      expect(response.status).toBe(200);
      const body = response.body as CourseBody[];
      const ids = body.map((course) => course.id);
      expect(ids).toContain(published.id);
      expect(ids).not.toContain(draft.id);
      expect(body.every((course) => course.status === 'PUBLISHED')).toBe(true);
    });

    it('lists every course without a filter', async () => {
      const draft = await api.draft();
      const published = await api.published();

      const ids = ((await api.http().get('/courses').expect(200)).body as CourseBody[]).map((course) => course.id);

      expect(ids).toEqual(expect.arrayContaining([draft.id, published.id]));
    });

    it('rejects an unknown status with 400', async () => {
      expect((await api.http().get('/courses?status=DELETED')).status).toBe(400);
    });
  });
});
