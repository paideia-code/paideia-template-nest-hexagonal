import { CourseTitle } from '../../domain/course-title';
import { LessonId, SectionId } from '../../domain/ids';
import { Lesson } from '../../domain/lesson';
import { LessonDuration } from '../../domain/lesson-duration';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import type { IdGenerator } from '../ports/id-generator';
import { loadCourse } from './load-course';

export interface AddLessonInput {
  courseId: string;
  sectionId: string;
  title: string;
  durationMinutes: number;
}

/** Adds a lesson at the end of a section. */
export class AddLesson {
  constructor(
    private readonly courses: CourseRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(input: AddLessonInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    const lesson = new Lesson(LessonId(this.ids.nextId()), CourseTitle.create(input.title), LessonDuration.create(input.durationMinutes));
    course.addLesson(SectionId(input.sectionId), lesson);
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
