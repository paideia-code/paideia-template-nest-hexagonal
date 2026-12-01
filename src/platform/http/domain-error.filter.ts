import { type ArgumentsHost, Catch, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { DomainError } from '../../shared/domain-error';
import { NotFoundError } from '../../shared/not-found-error';

/**
 * Translates domain errors to HTTP with NestJS's default error body ({ statusCode, message, error }):
 * DomainError -> 422, NotFoundError -> 404. Anything else goes to NestJS's default handling,
 * which answers 500 with a generic message and logs the original error.
 */
@Catch()
export class DomainErrorFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof DomainError) {
      return super.catch(new UnprocessableEntityException(exception.message), host);
    }
    if (exception instanceof NotFoundError) {
      return super.catch(new NotFoundException(exception.message), host);
    }
    return super.catch(exception, host);
  }
}
