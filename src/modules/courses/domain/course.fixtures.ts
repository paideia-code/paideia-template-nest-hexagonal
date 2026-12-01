import { Course } from './course';
import { CourseTitle } from './course-title';
import { CourseId, LessonId, SectionId } from './ids';
import { Lesson } from './lesson';
import { LessonDuration } from './lesson-duration';
import { Money } from './money';

/** Test helpers to build courses in a given state. Only imported from *.spec.ts files. */

export const lesson = (id: string, title = `Lesson ${id}`): Lesson => new Lesson(LessonId(id), CourseTitle.create(title), LessonDuration.create(10));

export function draftCourse(id = 'course-1'): Course {
  return Course.create({ id: CourseId(id), title: CourseTitle.create('Introducción a DDD'), price: Money.create(19.99, 'USD') });
}

/** A draft with one section ("section-1") holding the given lessons. */
export function draftCourseWithLessons(...lessonIds: string[]): Course {
  const course = draftCourse();
  course.addSection(SectionId('section-1'), CourseTitle.create('Fundamentos'));
  for (const id of lessonIds) {
    course.addLesson(SectionId('section-1'), lesson(id));
  }
  return course;
}

export function publishedCourse(...lessonIds: string[]): Course {
  const course = draftCourseWithLessons(...(lessonIds.length > 0 ? lessonIds : ['lesson-1']));
  course.publish();
  return course;
}

export function archivedCourse(): Course {
  const course = publishedCourse();
  course.archive();
  return course;
}
