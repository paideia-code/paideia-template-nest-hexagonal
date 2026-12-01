import { InvalidCourseTitleError, InvalidLessonDurationError, InvalidPriceError } from './course-errors';
import { CourseTitle } from './course-title';
import { LessonDuration } from './lesson-duration';
import { Money } from './money';

/** specs/courses/authoring: rules of each value of a course. */
describe('CourseTitle', () => {
  it('trims surrounding spaces', () => {
    expect(CourseTitle.create('  Introducción a DDD ').value).toBe('Introducción a DDD');
  });

  it('accepts 120 characters', () => {
    expect(CourseTitle.create('a'.repeat(120)).value).toHaveLength(120);
  });

  it.each(['', '   ', 'a'.repeat(121)])('rejects %j', (raw) => {
    expect(() => CourseTitle.create(raw)).toThrow(InvalidCourseTitleError);
  });

  it('is equal by value', () => {
    expect(CourseTitle.create('DDD').equals(CourseTitle.create(' DDD '))).toBe(true);
  });
});

describe('Money', () => {
  it('stores a decimal amount in cents', () => {
    const price = Money.create(19.99, 'USD');

    expect(price.cents).toBe(1999);
    expect(price.amount).toBe(19.99);
  });

  it('accepts zero (free course)', () => {
    expect(Money.create(0, 'USD').cents).toBe(0);
  });

  it.each([-1, 9.999, Number.NaN, Number.POSITIVE_INFINITY])('rejects the amount %p', (amount) => {
    expect(() => Money.create(amount, 'USD')).toThrow(InvalidPriceError);
  });

  it.each(['usd', 'US', 'USDT', ''])('rejects the currency %j', (currency) => {
    expect(() => Money.create(10, currency)).toThrow(InvalidPriceError);
  });

  it('is equal by amount and currency', () => {
    expect(Money.create(10, 'USD').equals(Money.fromCents(1000, 'USD'))).toBe(true);
    expect(Money.create(10, 'USD').equals(Money.create(10, 'EUR'))).toBe(false);
  });
});

describe('LessonDuration', () => {
  it('accepts whole minutes greater than zero', () => {
    expect(LessonDuration.create(12).minutes).toBe(12);
  });

  it.each([0, -5, 1.5])('rejects %p', (minutes) => {
    expect(() => LessonDuration.create(minutes)).toThrow(InvalidLessonDurationError);
  });
});
