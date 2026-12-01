import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import { loadCourse } from './load-course';

export interface GetCourseInput {
  courseId: string;
}

export class GetCourse {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: GetCourseInput): Promise<CourseOutput> {
    return toCourseOutput(await loadCourse(this.courses, input.courseId));
  }
}
