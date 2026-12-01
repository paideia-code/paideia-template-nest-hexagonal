import { DomainError } from '../../../shared/domain-error';
import { NotFoundError } from '../../../shared/not-found-error';

// Business rules (REST: 422).

export class InvalidCourseTitleError extends DomainError {
  readonly code = 'INVALID_COURSE_TITLE';
}

export class InvalidPriceError extends DomainError {
  readonly code = 'INVALID_PRICE';
}

export class InvalidLessonDurationError extends DomainError {
  readonly code = 'INVALID_LESSON_DURATION';
}

/** Invariant: a published course has at least one lesson. */
export class CourseWithoutContentError extends DomainError {
  readonly code = 'COURSE_WITHOUT_CONTENT';

  constructor(courseId: string) {
    super(`Course ${courseId} has no lessons; a published course needs at least one`);
  }
}

/** The lifecycle only moves forward: DRAFT -> PUBLISHED -> ARCHIVED. */
export class InvalidCourseTransitionError extends DomainError {
  readonly code = 'INVALID_COURSE_TRANSITION';

  constructor(courseId: string, from: string, to: string) {
    super(`Course ${courseId} cannot go from ${from} to ${to}`);
  }
}

/** An archived course is read-only. */
export class ArchivedCourseError extends DomainError {
  readonly code = 'ARCHIVED_COURSE';

  constructor(courseId: string) {
    super(`Course ${courseId} is archived and cannot be changed`);
  }
}

// Missing things (REST: 404).

export class CourseNotFoundError extends NotFoundError {
  readonly code = 'COURSE_NOT_FOUND';

  constructor(courseId: string) {
    super(`Course ${courseId} not found`);
  }
}

export class SectionNotFoundError extends NotFoundError {
  readonly code = 'SECTION_NOT_FOUND';

  constructor(sectionId: string) {
    super(`Section ${sectionId} not found`);
  }
}

export class LessonNotFoundError extends NotFoundError {
  readonly code = 'LESSON_NOT_FOUND';

  constructor(lessonId: string) {
    super(`Lesson ${lessonId} not found`);
  }
}
