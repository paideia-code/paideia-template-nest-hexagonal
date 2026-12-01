import { type ArgumentsHost, BadRequestException, HttpException, HttpStatus, Logger, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { ProblemDetailsFilter } from './problem-details.filter';
import { RequestValidationException } from './request-validation';

interface CapturedResponse {
  status?: number;
  headers: Record<string, string>;
  body?: Record<string, unknown>;
  ended: boolean;
}

interface InvokeOptions {
  path?: string;
  /** Express sets request.route only when a route matched; it is undefined for the router's own 404. */
  matchedRoute?: boolean;
  headersSent?: boolean;
  contextType?: string;
}

function invokeFilter(exception: unknown, { path = '/courses', matchedRoute = true, headersSent = false, contextType = 'http' }: InvokeOptions = {}): CapturedResponse {
  const captured: CapturedResponse = { headers: {}, ended: false };
  const response = {
    headersSent,
    end() {
      captured.ended = true;
      return this;
    },
    status(code: number) {
      captured.status = code;
      return this;
    },
    setHeader(name: string, value: string) {
      captured.headers[name.toLowerCase()] = value;
      return this;
    },
    send(body: string) {
      captured.body = JSON.parse(body) as Record<string, unknown>;
      return this;
    },
  };
  const host = {
    getType: () => contextType,
    switchToHttp: () => ({
      getRequest: () => ({ path, route: matchedRoute ? { path } : undefined }),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  new ProblemDetailsFilter().catch(exception, host);
  return captured;
}

describe('ProblemDetailsFilter', () => {
  let loggedErrors: jest.SpyInstance;

  beforeEach(() => {
    loggedErrors = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    loggedErrors.mockRestore();
  });

  it('writes RFC 9457 Problem Details with the problem+json content type', () => {
    const response = invokeFilter(new NotFoundException('Cannot GET /does-not-exist'), { path: '/does-not-exist', matchedRoute: false });

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: expect.any(String) as unknown,
      instance: '/does-not-exist',
      code: 'NOT_FOUND',
    });
  });

  it('maps a request validation error to 400 VALIDATION_FAILED with the errors list', () => {
    const errors = [{ field: 'title', message: 'title should not be empty' }];

    const response = invokeFilter(new RequestValidationException(errors));

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ status: 400, title: 'Bad Request', code: 'VALIDATION_FAILED', errors });
  });

  it('maps a body that cannot be parsed to 400 MALFORMED_REQUEST without the parser message', () => {
    const parserError = Object.assign(new SyntaxError('Unexpected end of JSON input near {"title":'), { type: 'entity.parse.failed', status: 400 });

    const response = invokeFilter(parserError);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'MALFORMED_REQUEST' });
    expect(response.body).not.toHaveProperty('errors');
    expect(JSON.stringify(response.body)).not.toContain('Unexpected end of JSON');
  });

  it('maps a parse error wrapped by NestJS in a BadRequestException to MALFORMED_REQUEST', () => {
    const parserError = Object.assign(new SyntaxError('Unexpected token'), { type: 'entity.parse.failed', status: 400 });

    const response = invokeFilter(new BadRequestException('Unexpected token', { cause: parserError }));

    expect(response.body).toMatchObject({ status: 400, code: 'MALFORMED_REQUEST' });
  });

  it('derives the code of any other HTTP exception from its status', () => {
    const response = invokeFilter(new PayloadTooLargeException());

    expect(response.status).toBe(413);
    expect(response.body).toMatchObject({ status: 413, title: 'Payload Too Large', code: 'PAYLOAD_TOO_LARGE' });
  });

  it('maps an unexpected error to 500 INTERNAL_ERROR without leaking its message and logs it', () => {
    const error = new Error('connection to 10.0.0.5 refused');

    const response = invokeFilter(error);

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({ status: 500, title: 'Internal Server Error', code: 'INTERNAL_ERROR' });
    expect(JSON.stringify(response.body)).not.toContain('10.0.0.5');
    expect(loggedErrors).toHaveBeenCalledWith(expect.stringContaining('connection to 10.0.0.5 refused'), error.stack);
  });

  it('treats a 5xx HTTP exception as unexpected and does not leak its message', () => {
    const response = invokeFilter(new HttpException('pool exhausted at db-primary', HttpStatus.SERVICE_UNAVAILABLE));

    expect(response.status).toBe(503);
    expect(JSON.stringify(response.body)).not.toContain('db-primary');
    expect(loggedErrors).toHaveBeenCalled();
  });

  it('keeps the message of a NotFoundException thrown by the code', () => {
    const response = invokeFilter(new NotFoundException('Course 42 not found'));

    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND', detail: 'Course 42 not found' });
  });

  it('uses a generic detail for the router 404 of an unknown route, without echoing the path', () => {
    const response = invokeFilter(new NotFoundException('Cannot GET /does-not-exist'), { path: '/does-not-exist', matchedRoute: false });

    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND', detail: 'The requested resource was not found.' });
  });

  it('logs the error and ends the response when headers were already sent', () => {
    const error = new Error('stream failed halfway');

    const response = invokeFilter(error, { headersSent: true });

    expect(response.status).toBeUndefined();
    expect(response.body).toBeUndefined();
    expect(response.ended).toBe(true);
    expect(loggedErrors).toHaveBeenCalledWith(expect.stringContaining('stream failed halfway'), error.stack);
  });

  it('does not handle non-HTTP contexts and rethrows the exception', () => {
    const error = new Error('rpc handler failed');

    expect(() => invokeFilter(error, { contextType: 'rpc' })).toThrow(error);
  });
});
