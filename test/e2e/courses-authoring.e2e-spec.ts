import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { type CourseBody, courses, createApp } from './app';

/** specs/courses/authoring */
describe('courses: authoring', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof courses>;

  beforeAll(async () => {
    app = await createApp();
    api = courses(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /courses', () => {
    it('creates a draft course with an empty syllabus', async () => {
      const response = await api
        .http()
        .post('/courses')
        .send({ title: 'Introducción a DDD', price: { amount: 19.99, currency: 'USD' } });

      expect(response.status).toBe(201);
      const { id, ...course } = response.body as CourseBody;
      expect(id).toMatch(/^[0-9a-f-]{36}$/);
      expect(course).toEqual({
        title: 'Introducción a DDD',
        description: '',
        price: { amount: 19.99, currency: 'USD' },
        status: 'DRAFT',
        sections: [],
      });
    });

    it('creates a free course', async () => {
      const response = await api
        .http()
        .post('/courses')
        .send({ title: 'Gratis', price: { amount: 0, currency: 'USD' } });

      expect(response.status).toBe(201);
    });

    it.each([
      ['a blank title', { title: '   ', price: { amount: 10, currency: 'USD' } }],
      ['a title of 121 characters', { title: 'a'.repeat(121), price: { amount: 10, currency: 'USD' } }],
      ['a negative amount', { title: 'DDD', price: { amount: -1, currency: 'USD' } }],
      ['an amount with three decimals', { title: 'DDD', price: { amount: 9.999, currency: 'USD' } }],
      ['a lowercase currency', { title: 'DDD', price: { amount: 10, currency: 'usd' } }],
    ])('rejects %s with 422', async (_, body) => {
      const response = await api.http().post('/courses').send(body);

      expect(response.status).toBe(422);
    });
  });

  describe('PATCH /courses/:id', () => {
    it('changes only the fields it receives', async () => {
      const { id } = (
        await api
          .http()
          .post('/courses')
          .send({ title: 'DDD', description: 'Táctico', price: { amount: 10, currency: 'USD' } })
          .expect(201)
      ).body as CourseBody;

      const response = await api.http().patch(`/courses/${id}`).send({ title: 'DDD en la práctica' });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ title: 'DDD en la práctica', description: 'Táctico' });
    });

    it('answers 404 for an unknown course', async () => {
      const response = await api.http().patch('/courses/00000000-0000-4000-8000-000000000000').send({ title: 'X' });

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /courses/:id/price', () => {
    it('replaces the price', async () => {
      const { id } = await api.draft();

      const response = await api.http().put(`/courses/${id}/price`).send({ amount: 9.99, currency: 'USD' });

      expect(response.status).toBe(200);
      expect((response.body as CourseBody).price).toEqual({ amount: 9.99, currency: 'USD' });
    });
  });

  describe('POST /courses/:id/sections', () => {
    it('adds an empty section', async () => {
      const { id } = await api.draft();

      const response = await api.http().post(`/courses/${id}/sections`).send({ title: 'Fundamentos' });

      expect(response.status).toBe(201);
      expect((response.body as CourseBody).sections.map(({ title, lessons }) => ({ title, lessons }))).toEqual([{ title: 'Fundamentos', lessons: [] }]);
    });

    it('keeps sections in order', async () => {
      const { id } = await api.draft();
      await api.withSection(id, 'Fundamentos');

      const course = await api.withSection(id, 'Agregados');

      expect(course.sections.map((section) => section.title)).toEqual(['Fundamentos', 'Agregados']);
    });
  });

  describe('POST /courses/:id/sections/:sectionId/lessons', () => {
    it('adds a lesson to the section', async () => {
      const course = await api.withSection((await api.draft()).id);

      const response = await api.http().post(`/courses/${course.id}/sections/${course.sections[0].id}/lessons`).send({ title: 'Qué es un agregado', durationMinutes: 12 });

      expect(response.status).toBe(201);
      expect((response.body as CourseBody).sections[0].lessons.map(({ title, durationMinutes }) => ({ title, durationMinutes }))).toEqual([{ title: 'Qué es un agregado', durationMinutes: 12 }]);
    });

    it('rejects a duration of 0 with 422', async () => {
      const course = await api.withSection((await api.draft()).id);

      const response = await api.http().post(`/courses/${course.id}/sections/${course.sections[0].id}/lessons`).send({ title: 'Lección', durationMinutes: 0 });

      expect(response.status).toBe(422);
    });

    it('answers 404 for a section the course does not have', async () => {
      const { id } = await api.draft();

      const response = await api.http().post(`/courses/${id}/sections/missing/lessons`).send({ title: 'Lección', durationMinutes: 5 });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /courses/:id/sections/:sectionId/lessons/:lessonId', () => {
    it('removes the lesson', async () => {
      const course = await api.draftWithLesson();
      const sectionId = course.sections[0].id;
      const second = await api.withLesson(course.id, sectionId, 'Invariantes');
      const [first, kept] = second.sections[0].lessons;

      const response = await api.http().delete(`/courses/${course.id}/sections/${sectionId}/lessons/${first.id}`);

      expect(response.status).toBe(200);
      expect((response.body as CourseBody).sections[0].lessons).toEqual([kept]);
    });

    it('answers 404 for a lesson the section does not have', async () => {
      const course = await api.draftWithLesson();

      const response = await api.http().delete(`/courses/${course.id}/sections/${course.sections[0].id}/lessons/missing`);

      expect(response.status).toBe(404);
    });
  });
});
