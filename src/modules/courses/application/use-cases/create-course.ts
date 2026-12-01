import { Course } from '../../domain/course';
import { CourseTitle } from '../../domain/course-title';
import { CourseId } from '../../domain/ids';
import { Money } from '../../domain/money';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import type { IdGenerator } from '../ports/id-generator';

export interface CreateCourseInput {
  title: string;
  description?: string;
  price: { amount: number; currency: string };
}

/** Creates a draft course with an empty syllabus. */
export class CreateCourse {
  constructor(
    private readonly courses: CourseRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(input: CreateCourseInput): Promise<CourseOutput> {
    const course = Course.create({
      id: CourseId(this.ids.nextId()),
      title: CourseTitle.create(input.title),
      description: input.description,
      price: Money.create(input.price.amount, input.price.currency),
    });
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
