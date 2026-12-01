import { LessonNotFoundError } from './course-errors';
import type { CourseTitle } from './course-title';
import type { LessonId, SectionId } from './ids';
import type { Lesson } from './lesson';

/**
 * Entity inside the Course aggregate: a chapter of the syllabus with its lessons in order.
 * Immutable: changes return a new Section that Course puts in place of the old one. That way code holding
 * `course.sections` cannot change the syllabus behind Course's back, and every change goes through the root.
 */
export class Section {
  constructor(
    readonly id: SectionId,
    readonly title: CourseTitle,
    readonly lessons: readonly Lesson[] = [],
  ) {}

  withLesson(lesson: Lesson): Section {
    return new Section(this.id, this.title, [...this.lessons, lesson]);
  }

  withoutLesson(lessonId: LessonId): Section {
    if (!this.lessons.some((lesson) => lesson.id === lessonId)) {
      throw new LessonNotFoundError(lessonId);
    }
    return new Section(
      this.id,
      this.title,
      this.lessons.filter((lesson) => lesson.id !== lessonId),
    );
  }
}
