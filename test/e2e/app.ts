import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';

/** The whole service, against the database in DATABASE_URL (see setup.ts). */
export async function createApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
  return app.init();
}

export interface CourseBody {
  id: string;
  title: string;
  description: string;
  price: { amount: number; currency: string };
  status: string;
  sections: { id: string; title: string; lessons: { id: string; title: string; durationMinutes: number }[] }[];
}

/** Builds courses through the API, so tests start from a given state. Every course is new: tests do not share data. */
export function courses(app: INestApplication<App>) {
  const http = () => request(app.getHttpServer());

  async function draft(title = 'Introducción a DDD'): Promise<CourseBody> {
    const response = await http()
      .post('/courses')
      .send({ title, price: { amount: 19.99, currency: 'USD' } })
      .expect(201);
    return response.body as CourseBody;
  }

  async function withSection(courseId: string, title = 'Fundamentos'): Promise<CourseBody> {
    const response = await http().post(`/courses/${courseId}/sections`).send({ title }).expect(201);
    return response.body as CourseBody;
  }

  async function withLesson(courseId: string, sectionId: string, title = 'Qué es un agregado'): Promise<CourseBody> {
    const response = await http().post(`/courses/${courseId}/sections/${sectionId}/lessons`).send({ title, durationMinutes: 12 }).expect(201);
    return response.body as CourseBody;
  }

  /** A draft with one section and one lesson. */
  async function draftWithLesson(title?: string): Promise<CourseBody> {
    const course = await draft(title);
    const sectionId = (await withSection(course.id)).sections[0].id;
    return withLesson(course.id, sectionId);
  }

  async function published(title?: string): Promise<CourseBody> {
    const course = await draftWithLesson(title);
    return (await http().post(`/courses/${course.id}/publish`).expect(200)).body as CourseBody;
  }

  async function archived(): Promise<CourseBody> {
    const course = await published();
    return (await http().post(`/courses/${course.id}/archive`).expect(200)).body as CourseBody;
  }

  async function get(courseId: string): Promise<CourseBody> {
    return (await http().get(`/courses/${courseId}`).expect(200)).body as CourseBody;
  }

  return { http, draft, withSection, withLesson, draftWithLesson, published, archived, get };
}
