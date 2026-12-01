import { Money } from '../../domain/money';
import { type CourseOutput, toCourseOutput } from '../course-output';
import type { CourseRepository } from '../ports/course-repository';
import { loadCourse } from './load-course';

export interface ChangeCoursePriceInput {
  courseId: string;
  price: { amount: number; currency: string };
}

export class ChangeCoursePrice {
  constructor(private readonly courses: CourseRepository) {}

  async execute(input: ChangeCoursePriceInput): Promise<CourseOutput> {
    const course = await loadCourse(this.courses, input.courseId);
    course.changePrice(Money.create(input.price.amount, input.price.currency));
    await this.courses.save(course);
    return toCourseOutput(course);
  }
}
