import { HttpException, HttpStatus } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

export interface FieldError {
  /** Path of the invalid field; nested fields are separated by dots (address.street, items.0.name). */
  field: string;
  message: string;
}

/** The input of a request does not have the format the endpoint requires. Mapped to 400 VALIDATION_FAILED. */
export class RequestValidationException extends HttpException {
  constructor(readonly errors: readonly FieldError[]) {
    super('Request validation failed', HttpStatus.BAD_REQUEST);
  }
}

/** exceptionFactory of the global ValidationPipe: one entry per violated constraint. */
export function createRequestValidationException(validationErrors: ValidationError[]): RequestValidationException {
  return new RequestValidationException(validationErrors.flatMap((error) => toFieldErrors(error, '')));
}

function toFieldErrors(error: ValidationError, parentPath: string): FieldError[] {
  const field = parentPath === '' ? error.property : `${parentPath}.${error.property}`;
  const own = Object.values(error.constraints ?? {}).map((message) => ({ field, message }));
  const nested = (error.children ?? []).flatMap((child) => toFieldErrors(child, field));
  return [...own, ...nested];
}
