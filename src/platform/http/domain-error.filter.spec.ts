import type { ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter, type HttpAdapterHost } from '@nestjs/core';
import { DomainError } from '../../shared/domain-error';
import { NotFoundError } from '../../shared/not-found-error';
import { DomainErrorFilter } from './domain-error.filter';

class RuleBrokenError extends DomainError {
  readonly code = 'RULE_BROKEN';
}

class ThingNotFoundError extends NotFoundError {
  readonly code = 'THING_NOT_FOUND';
}

function replyTo(exception: unknown): { body: unknown; status: number } {
  const reply = jest.fn();
  const applicationRef = { reply, isHeadersSent: () => false, end: jest.fn() };
  const filter = new DomainErrorFilter(applicationRef as unknown as HttpAdapterHost['httpAdapter']);
  const host = { getArgByIndex: () => ({}) } as unknown as ArgumentsHost;

  filter.catch(exception, host);

  const [[, body, status]] = reply.mock.calls as [[unknown, unknown, number]];
  return { body, status };
}

/** specs/platform/http-errors */
describe('DomainErrorFilter', () => {
  beforeAll(() => {
    jest.spyOn(BaseExceptionFilter['logger'], 'error').mockImplementation(() => undefined);
  });

  it('maps a DomainError to 422 with its message', () => {
    expect(replyTo(new RuleBrokenError('Course has no lessons'))).toEqual({
      status: 422,
      body: { statusCode: 422, message: 'Course has no lessons', error: 'Unprocessable Entity' },
    });
  });

  it('maps a NotFoundError to 404 with its message', () => {
    expect(replyTo(new ThingNotFoundError('Course 42 not found'))).toEqual({
      status: 404,
      body: { statusCode: 404, message: 'Course 42 not found', error: 'Not Found' },
    });
  });

  it('answers any other error with a generic 500', () => {
    const { status, body } = replyTo(new Error('connection to 10.0.0.5 refused'));

    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('10.0.0.5');
  });
});
