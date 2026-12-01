import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import { loadCourse } from './load-course';

export interface ArchiveCourseInput {
  courseId: string;
}

export class ArchiveCourse {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: ArchiveCourseInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    course.archive();
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
