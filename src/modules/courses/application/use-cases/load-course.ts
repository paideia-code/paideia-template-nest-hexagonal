import type { Course } from '../../domain/course';
import { CourseNotFoundError } from '../../domain/course-errors';
import { CourseId } from '../../domain/ids';
import type { CourseRepository } from '../ports/course-repository';

/** Loads a course or fails with CourseNotFoundError. First step of every command and of GetCourse. */
export async function loadCourse(courses: CourseRepository, courseId: string): Promise<Course> {
  const course = await courses.findById(CourseId(courseId));
  if (!course) {
    throw new CourseNotFoundError(courseId);
  }
  return course;
}
