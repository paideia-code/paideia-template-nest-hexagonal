import { CourseTitle } from '../../domain/course-title';
import { SectionId } from '../../domain/ids';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import type { IdGenerator } from '../ports/id-generator';
import { loadCourse } from './load-course';

export interface AddSectionInput {
  courseId: string;
  title: string;
}

/** Adds an empty section at the end of the syllabus. */
export class AddSection {
  constructor(
    private readonly courses: CourseRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(input: AddSectionInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    course.addSection(SectionId(this.ids.nextId()), CourseTitle.create(input.title));
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
