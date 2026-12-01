import { InvalidCourseTitleError } from './course-errors';

/**
 * Value object: the title of a course, a section or a lesson.
 * Between 1 and 120 characters once surrounding spaces are trimmed. Immutable; equal by value.
 */
export class CourseTitle {
  static readonly MAX_LENGTH = 120;

  private constructor(readonly value: string) {}

  static create(raw: string): CourseTitle {
    const value = raw.trim();
    if (value.length === 0 || value.length > CourseTitle.MAX_LENGTH) {
      throw new InvalidCourseTitleError(`A title must have between 1 and ${CourseTitle.MAX_LENGTH} characters`);
    }
    return new CourseTitle(value);
  }

  equals(other: CourseTitle): boolean {
    return this.value === other.value;
  }
}
