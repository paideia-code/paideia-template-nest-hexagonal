import type { Course } from '../domain/course';
import type { CourseStatus } from '../domain/course-status';

/**
 * What every course use case returns: plain data, no behavior. The Course aggregate never leaves the application
 * layer, so an adapter cannot change it without going through a use case.
 */
export interface CourseOutput {
  id: string;
  title: string;
  description: string;
  price: { amount: number; currency: string };
  status: CourseStatus;
  sections: {
    id: string;
    title: string;
    lessons: { id: string; title: string; durationMinutes: number }[];
  }[];
}

export function toCourseOutput(course: Course): CourseOutput {
  return {
    id: course.id,
    title: course.title.value,
    description: course.description,
    price: { amount: course.price.amount, currency: course.price.currency },
    status: course.status,
    sections: course.sections.map((section) => ({
      id: section.id,
      title: section.title.value,
      lessons: section.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title.value, durationMinutes: lesson.duration.minutes })),
    })),
  };
}
