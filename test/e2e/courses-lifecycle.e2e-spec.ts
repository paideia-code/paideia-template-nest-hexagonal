import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { type CourseBody, courses, createApp } from './app';

/** specs/courses/lifecycle */
describe('courses: lifecycle', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof courses>;

  beforeAll(async () => {
    app = await createApp();
    api = courses(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /courses/:id/publish', () => {
    it('publishes a draft with a lesson', async () => {
      const course = await api.draftWithLesson();

      const response = await api.http().post(`/courses/${course.id}/publish`);

      expect(response.status).toBe(200);
      expect((response.body as CourseBody).status).toBe('PUBLISHED');
    });

    it('rejects a draft without sections and keeps it a draft', async () => {
      const { id } = await api.draft();

      const response = await api.http().post(`/courses/${id}/publish`);

      expect(response.status).toBe(422);
      expect((await api.get(id)).status).toBe('DRAFT');
    });

    it('rejects a draft whose sections are empty', async () => {
      const { id } = await api.withSection((await api.draft()).id);

      expect((await api.http().post(`/courses/${id}/publish`)).status).toBe(422);
    });

    it('rejects publishing twice', async () => {
      const { id } = await api.published();

      expect((await api.http().post(`/courses/${id}/publish`)).status).toBe(422);
    });

    it('rejects publishing an archived course and keeps it archived', async () => {
      const { id } = await api.archived();

      expect((await api.http().post(`/courses/${id}/publish`)).status).toBe(422);
      expect((await api.get(id)).status).toBe('ARCHIVED');
    });
  });

  describe('POST /courses/:id/archive', () => {
    it('archives a published course', async () => {
      const { id } = await api.published();

      const response = await api.http().post(`/courses/${id}/archive`);

      expect(response.status).toBe(200);
      expect((response.body as CourseBody).status).toBe('ARCHIVED');
    });

    it('rejects archiving a draft and keeps it a draft', async () => {
      const { id } = await api.draftWithLesson();

      expect((await api.http().post(`/courses/${id}/archive`)).status).toBe(422);
      expect((await api.get(id)).status).toBe('DRAFT');
    });
  });

  describe('editing a published course', () => {
    it('accepts a new price', async () => {
      const { id } = await api.published();

      expect((await api.http().put(`/courses/${id}/price`).send({ amount: 5, currency: 'USD' })).status).toBe(200);
    });

    it('rejects removing its last lesson and keeps it', async () => {
      const course = await api.published();
      const [section] = course.sections;

      const response = await api.http().delete(`/courses/${course.id}/sections/${section.id}/lessons/${section.lessons[0].id}`);

      expect(response.status).toBe(422);
      expect((await api.get(course.id)).sections[0].lessons).toHaveLength(1);
    });
  });

  describe('an archived course is read-only', () => {
    it('rejects a new title and keeps the old one', async () => {
      const course = await api.archived();

      expect((await api.http().patch(`/courses/${course.id}`).send({ title: 'Otro' })).status).toBe(422);
      expect((await api.get(course.id)).title).toBe(course.title);
    });

    it('rejects a new section', async () => {
      const { id } = await api.archived();

      expect((await api.http().post(`/courses/${id}/sections`).send({ title: 'Extra' })).status).toBe(422);
    });
  });
});
