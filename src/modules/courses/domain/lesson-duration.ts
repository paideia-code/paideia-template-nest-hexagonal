import { InvalidLessonDurationError } from './course-errors';

/** Value object: how long a lesson takes, in whole minutes greater than zero. Immutable; equal by value. */
export class LessonDuration {
  private constructor(readonly minutes: number) {}

  static create(minutes: number): LessonDuration {
    if (!Number.isSafeInteger(minutes) || minutes <= 0) {
      throw new InvalidLessonDurationError('A lesson duration must be a whole number of minutes greater than 0');
    }
    return new LessonDuration(minutes);
  }

  equals(other: LessonDuration): boolean {
    return this.minutes === other.minutes;
  }
}
