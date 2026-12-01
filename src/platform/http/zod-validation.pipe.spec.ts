import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

const schema = z.object({ title: z.string(), price: z.object({ amount: z.number() }) });

/** specs/platform/http-errors */
describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(schema);

  it('returns the parsed value when the shape is valid', () => {
    expect(pipe.transform({ title: 'DDD', price: { amount: 10 }, extra: true })).toEqual({ title: 'DDD', price: { amount: 10 } });
  });

  it('rejects an invalid shape naming every field', () => {
    let error: unknown;
    try {
      pipe.transform({ title: 42, price: { amount: 'abc' } });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(BadRequestException);
    const { message } = (error as BadRequestException).getResponse() as { message: string[] };
    expect(message).toEqual([expect.stringMatching(/^title: /), expect.stringMatching(/^price\.amount: /)]);
  });
});
