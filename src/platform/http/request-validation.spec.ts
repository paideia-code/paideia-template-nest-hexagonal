import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString, ValidateNested, validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { createRequestValidationException, RequestValidationException } from './request-validation';

class AddressDto {
  @IsString()
  @IsNotEmpty()
  street!: string;
}

class SampleDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsNumber()
  capacity!: number;

  @ValidateNested()
  @Type(() => AddressDto)
  address!: AddressDto;
}

function validationErrorsOf(payload: object) {
  return validateSync(plainToInstance(SampleDto, payload));
}

describe('createRequestValidationException', () => {
  it('creates a 400 exception with one entry per violated constraint', () => {
    const exception = createRequestValidationException(validationErrorsOf({ title: '', capacity: 'abc', address: { street: 'Main' } }));

    expect(exception).toBeInstanceOf(RequestValidationException);
    expect(exception.getStatus()).toBe(400);
    expect(exception.errors).toEqual(
      expect.arrayContaining([
        { field: 'title', message: 'title should not be empty' },
        { field: 'capacity', message: expect.stringContaining('capacity must be a number') as unknown },
      ]),
    );
    expect(exception.errors.every(({ field }) => field === 'title' || field === 'capacity')).toBe(true);
  });

  it('names nested fields with dots', () => {
    const exception = createRequestValidationException(validationErrorsOf({ title: 'Course', capacity: 10, address: { street: '' } }));

    expect(exception.errors).toEqual([{ field: 'address.street', message: 'street should not be empty' }]);
  });
});
