import { Body, Controller, Get, type INestApplication, Logger, NotFoundException, Param, Post } from '@nestjs/common';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types';
import { createTestApp } from '../support/app';

class CreateSampleDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsNumber()
  capacity!: number;
}

/** Registered only in this test: an endpoint that validates its input and one that fails unexpectedly. */
@Controller('samples')
class SamplesTestController {
  @Post()
  create(@Body() dto: CreateSampleDto): CreateSampleDto {
    return dto;
  }

  @Get('failure')
  fail(): never {
    throw new Error('connection to 10.0.0.5 refused');
  }

  @Get(':id')
  find(@Param('id') id: string): never {
    throw new NotFoundException(`Sample ${id} not found`);
  }
}

const PROBLEM_CONTENT_TYPE = /^application\/problem\+json/;

/** specs/platform/http-errors */
describe('HTTP errors', () => {
  let app: INestApplication<App>;
  let loggedErrors: jest.SpyInstance;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [SamplesTestController] });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    loggedErrors = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    loggedErrors.mockRestore();
  });

  it('responds with Problem Details: content type and every field', async () => {
    const response = await request(app.getHttpServer()).get('/does-not-exist');

    expect(response.headers['content-type']).toMatch(PROBLEM_CONTENT_TYPE);
    expect(Object.keys(response.body as object).sort()).toEqual(['code', 'detail', 'instance', 'status', 'title', 'type']);
    expect(response.body).toMatchObject({ status: response.status, instance: '/does-not-exist' });
  });

  it('responds 400 VALIDATION_FAILED with one error per invalid field', async () => {
    const response = await request(app.getHttpServer()).post('/samples').send({ title: '', capacity: 'abc' });

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(PROBLEM_CONTENT_TYPE);
    expect(response.body).toMatchObject({ status: 400, code: 'VALIDATION_FAILED', instance: '/samples' });
    const fields = (response.body as { errors: { field: string }[] }).errors.map(({ field }) => field);
    expect(fields).toContain('title');
    expect(fields).toContain('capacity');
  });

  it('accepts a valid request', async () => {
    await request(app.getHttpServer()).post('/samples').send({ title: 'Course', capacity: 10 }).expect(201);
  });

  it('responds 400 MALFORMED_REQUEST when the JSON body has invalid syntax', async () => {
    const response = await request(app.getHttpServer()).post('/samples').set('Content-Type', 'application/json').send('{"title":');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(PROBLEM_CONTENT_TYPE);
    expect(response.body).toMatchObject({ status: 400, code: 'MALFORMED_REQUEST' });
    expect(response.body).not.toHaveProperty('errors');
  });

  it('responds 404 NOT_FOUND for an unknown route', async () => {
    const response = await request(app.getHttpServer()).get('/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND', instance: '/does-not-exist', detail: 'The requested resource was not found.' });
  });

  it('keeps the message of a NotFoundException thrown by an endpoint', async () => {
    const response = await request(app.getHttpServer()).get('/samples/42');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND', instance: '/samples/42', detail: 'Sample 42 not found' });
  });

  it('responds 500 INTERNAL_ERROR without internal details and logs the original error', async () => {
    const response = await request(app.getHttpServer()).get('/samples/failure');

    expect(response.status).toBe(500);
    expect(response.headers['content-type']).toMatch(PROBLEM_CONTENT_TYPE);
    expect(response.body).toMatchObject({ status: 500, code: 'INTERNAL_ERROR' });
    expect(JSON.stringify(response.body)).not.toContain('10.0.0.5');
    expect(JSON.stringify(response.body)).not.toMatch(/\bat \S+:\d+:\d+/);
    expect(loggedErrors).toHaveBeenCalledWith(expect.stringContaining('connection to 10.0.0.5 refused'), expect.stringContaining('at '));
  });
});
