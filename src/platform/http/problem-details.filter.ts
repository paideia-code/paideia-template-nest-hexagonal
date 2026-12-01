import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus, Logger, NotFoundException } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import type { Request, Response } from 'express';
import { type FieldError, RequestValidationException } from './request-validation';

/** RFC 9457 Problem Details, with the project's `code` and `errors` extensions (specs/platform/http-errors). */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  errors?: readonly FieldError[];
}

type Problem = Pick<ProblemDetails, 'status' | 'code' | 'detail' | 'errors'>;

const PROBLEM_CONTENT_TYPE = 'application/problem+json; charset=utf-8';

/**
 * The only place that writes error responses of the REST API.
 *
 * Messages of unexpected errors (anything that is not a 4xx HttpException) never reach the client:
 * they can contain hosts, SQL or internal names. They are logged with their stack trace instead.
 *
 * It only handles HTTP: in other contexts (RPC, WebSocket) the exception is rethrown for their own handling.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      throw exception;
    }
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    // The response already started (a stream failed halfway, or a handler wrote it): it can no longer change.
    if (response.headersSent) {
      this.logUnexpected(exception);
      response.end();
      return;
    }

    const { status, code, detail, errors } = this.toProblem(exception, request);
    const problem: ProblemDetails = {
      type: 'about:blank',
      title: STATUS_CODES[status] ?? 'Error',
      status,
      detail,
      instance: request.path,
      code,
      ...(errors === undefined ? {} : { errors }),
    };

    response.status(status).setHeader('Content-Type', PROBLEM_CONTENT_TYPE).send(JSON.stringify(problem));
  }

  private toProblem(exception: unknown, request: Request): Problem {
    if (exception instanceof RequestValidationException) {
      return { status: HttpStatus.BAD_REQUEST, code: 'VALIDATION_FAILED', detail: 'The request has invalid fields.', errors: exception.errors };
    }
    if (isBodyParseError(exception) || (exception instanceof HttpException && isBodyParseError(exception.cause))) {
      return { status: HttpStatus.BAD_REQUEST, code: 'MALFORMED_REQUEST', detail: 'The request body could not be parsed.' };
    }
    // No matched route (request.route is unset): the router's 404, whose message would echo the path.
    if (exception instanceof NotFoundException && (request.route as unknown) === undefined) {
      return { status: HttpStatus.NOT_FOUND, code: 'NOT_FOUND', detail: 'The requested resource was not found.' };
    }
    if (exception instanceof HttpException && exception.getStatus() < 500) {
      const status = exception.getStatus();
      return { status, code: codeOf(status), detail: exception.message };
    }

    this.logUnexpected(exception);
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    return {
      status,
      code: status === 500 ? 'INTERNAL_ERROR' : codeOf(status),
      detail: 'An unexpected error occurred. It has been logged.',
    };
  }

  private logUnexpected(exception: unknown): void {
    if (exception instanceof Error) {
      this.logger.error(`${exception.name}: ${exception.message}`, exception.stack);
    } else {
      this.logger.error(`Non-error value thrown: ${String(exception)}`);
    }
  }
}

/** Errors raised by the JSON body parser (body-parser) when the body has invalid syntax. */
function isBodyParseError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { type?: unknown }).type === 'entity.parse.failed';
}

/** 413 -> PAYLOAD_TOO_LARGE, using Nest's HttpStatus names. */
function codeOf(status: number): string {
  const name = (HttpStatus as unknown as Record<number, string | undefined>)[status];
  return name ?? `HTTP_${status}`;
}
