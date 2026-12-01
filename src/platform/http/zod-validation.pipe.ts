import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

/**
 * Validates the shape of a request body, query or params with a zod schema and returns the parsed value.
 * Answers 400 with one "field: reason" message per problem. Only shape belongs here (types, presence):
 * business rules live in the domain, which answers 422.
 *
 * Usage: `@Body(new ZodValidationPipe(schema)) body: z.infer<typeof schema>`
 */
export class ZodValidationPipe<Schema extends z.ZodType> implements PipeTransform<unknown, z.infer<Schema>> {
  constructor(private readonly schema: Schema) {}

  transform(value: unknown): z.infer<Schema> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException(result.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`));
    }
    return result.data;
  }
}
