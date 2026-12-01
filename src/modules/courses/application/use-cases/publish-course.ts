import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import { loadCourse } from './load-course';

export interface PublishCourseInput {
  courseId: string;
}

export class PublishCourse {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: PublishCourseInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    course.publish();
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
