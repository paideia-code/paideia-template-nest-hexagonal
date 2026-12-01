import type { CourseStatus } from '../../domain/course-status';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';

export interface ListCoursesInput {
  status?: CourseStatus;
}

export class ListCourses {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: ListCoursesInput): Promise<CourseOutput[]> {
    return (await this.courses.findAll(input.status)).map(toCourseOutput);
  }
}
