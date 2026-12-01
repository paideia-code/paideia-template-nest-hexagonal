import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ProblemDetailsFilter } from './problem-details.filter';
import { createRequestValidationException } from './request-validation';

/**
 * Cross-cutting behavior of the REST adapter, registered globally:
 * - input format validation of DTOs (class-validator), reported as VALIDATION_FAILED;
 * - a single error format for every response (RFC 9457 Problem Details).
 */
@Module({
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        exceptionFactory: createRequestValidationException,
      }),
    },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class HttpPlatformModule {}
