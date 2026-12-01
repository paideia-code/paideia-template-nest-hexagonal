import { LessonId, SectionId } from '../../domain/ids';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import { loadCourse } from './load-course';

export interface RemoveLessonInput {
  courseId: string;
  sectionId: string;
  lessonId: string;
}

export class RemoveLesson {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: RemoveLessonInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    course.removeLesson(SectionId(input.sectionId), LessonId(input.lessonId));
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
