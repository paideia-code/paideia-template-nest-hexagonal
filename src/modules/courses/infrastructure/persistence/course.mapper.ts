import { Course } from '../../domain/course';
import type { CourseStatus } from '../../domain/course-status';
import { CourseTitle } from '../../domain/course-title';
import { CourseId, LessonId, SectionId } from '../../domain/ids';
import { Lesson } from '../../domain/lesson';
import { LessonDuration } from '../../domain/lesson-duration';
import { Money } from '../../domain/money';
import { Section } from '../../domain/section';
import type { CourseLessonOrmEntity } from './course-lesson.orm-entity';
import type { CourseSectionOrmEntity } from './course-section.orm-entity';
import type { CourseOrmEntity } from './course.orm-entity';

export interface CourseRows {
  course: Omit<CourseOrmEntity, 'createdAt'>;
  sections: Omit<CourseSectionOrmEntity, 'course'>[];
  lessons: Omit<CourseLessonOrmEntity, 'section'>[];
}

/** Translates between the Course aggregate and its rows. Positions keep the syllabus order. */
export const CourseMapper = {
  toRows(course: Course): CourseRows {
    return {
      course: {
        id: course.id,
        title: course.title.value,
        description: course.description,
        priceCents: course.price.cents,
        priceCurrency: course.price.currency,
        status: course.status,
      },
      sections: course.sections.map((section, position) => ({ id: section.id, courseId: course.id, position, title: section.title.value })),
      lessons: course.sections.flatMap((section) =>
        section.lessons.map((lesson, position) => ({
          id: lesson.id,
          sectionId: section.id,
          position,
          title: lesson.title.value,
          durationMinutes: lesson.duration.minutes,
        })),
      ),
    };
  },

  /** `sections` and `lessons` may include rows of other courses; they must be ordered by position. */
  toDomain(course: CourseOrmEntity, sections: CourseSectionOrmEntity[], lessons: CourseLessonOrmEntity[]): Course {
    return Course.reconstitute({
      id: CourseId(course.id),
      title: CourseTitle.create(course.title),
      description: course.description,
      price: Money.fromCents(course.priceCents, course.priceCurrency),
      status: course.status as CourseStatus,
      sections: sections
        .filter((section) => section.courseId === course.id)
        .map(
          (section) =>
            new Section(
              SectionId(section.id),
              CourseTitle.create(section.title),
              lessons
                .filter((lesson) => lesson.sectionId === section.id)
                .map((lesson) => new Lesson(LessonId(lesson.id), CourseTitle.create(lesson.title), LessonDuration.create(lesson.durationMinutes))),
            ),
        ),
    });
  },
};
