import { CourseTitle } from '../../domain/course-title';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import { loadCourse } from './load-course';

export interface EditCourseDetailsInput {
  courseId: string;
  title?: string;
  description?: string;
}

/** Changes the title, the description or both; fields left out stay as they are. */
export class EditCourseDetails {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: EditCourseDetailsInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    if (input.title !== undefined) {
      course.rename(CourseTitle.create(input.title));
    }
    if (input.description !== undefined) {
      course.describe(input.description);
    }
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
