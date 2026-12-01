import type { CourseTitle } from './course-title';
import type { LessonId } from './ids';
import type { LessonDuration } from './lesson-duration';

/**
 * Entity inside the Course aggregate: has identity (id) but is only reachable through its Course.
 * Only metadata: the lesson's material (video, files) belongs to another context.
 */
export class Lesson {
  constructor(
    readonly id: LessonId,
    readonly title: CourseTitle,
    readonly duration: LessonDuration,
  ) {}
}
