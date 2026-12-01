import { ArchivedCourseError, CourseWithoutContentError, InvalidCourseTransitionError } from './course-errors';
import { archivedCourse, draftCourse, draftCourseWithLessons, lesson, publishedCourse } from './course.fixtures';
import { CourseStatus } from './course-status';
import { CourseTitle } from './course-title';
import { LessonId, SectionId } from './ids';
import { Money } from './money';

/** specs/courses/lifecycle */
describe('Course (lifecycle)', () => {
  describe('publish', () => {
    it('publishes a draft with at least one lesson', () => {
      const course = draftCourseWithLessons('l1');

      course.publish();

      expect(course.status).toBe(CourseStatus.Published);
    });

    it('rejects a draft without sections and stays a draft', () => {
      const course = draftCourse();

      expect(() => course.publish()).toThrow(CourseWithoutContentError);
      expect(course.status).toBe(CourseStatus.Draft);
    });

    it('rejects a draft whose sections are empty', () => {
      expect(() => draftCourseWithLessons().publish()).toThrow(CourseWithoutContentError);
    });

    it('rejects publishing twice', () => {
      expect(() => publishedCourse().publish()).toThrow(InvalidCourseTransitionError);
    });

    it('rejects publishing an archived course and stays archived', () => {
      const course = archivedCourse();

      expect(() => course.publish()).toThrow(InvalidCourseTransitionError);
      expect(course.status).toBe(CourseStatus.Archived);
    });
  });

  describe('archive', () => {
    it('archives a published course', () => {
      const course = publishedCourse();

      course.archive();

      expect(course.status).toBe(CourseStatus.Archived);
    });

    it('rejects archiving a draft and stays a draft', () => {
      const course = draftCourseWithLessons('l1');

      expect(() => course.archive()).toThrow(InvalidCourseTransitionError);
      expect(course.status).toBe(CourseStatus.Draft);
    });
  });

  describe('editing a published course', () => {
    it('accepts the same changes as a draft', () => {
      const course = publishedCourse('l1');

      course.changePrice(Money.create(5, 'USD'));
      course.addSection(SectionId('s2'), CourseTitle.create('Extra'));
      course.addLesson(SectionId('s2'), lesson('l2'));
      course.removeLesson(SectionId('section-1'), LessonId('l1'));

      expect(course.price.amount).toBe(5);
      expect(course.sections.flatMap((s) => s.lessons.map((l) => l.id))).toEqual(['l2']);
    });

    it('rejects removing its last lesson and keeps it', () => {
      const course = publishedCourse('l1');

      expect(() => course.removeLesson(SectionId('section-1'), LessonId('l1'))).toThrow(CourseWithoutContentError);
      expect(course.sections[0].lessons).toHaveLength(1);
    });
  });

  describe('an archived course is read-only', () => {
    it.each([
      ['rename', (c: ReturnType<typeof archivedCourse>) => c.rename(CourseTitle.create('Otro'))],
      ['describe', (c: ReturnType<typeof archivedCourse>) => c.describe('Otra')],
      ['changePrice', (c: ReturnType<typeof archivedCourse>) => c.changePrice(Money.create(1, 'USD'))],
      ['addSection', (c: ReturnType<typeof archivedCourse>) => c.addSection(SectionId('s2'), CourseTitle.create('Extra'))],
      ['addLesson', (c: ReturnType<typeof archivedCourse>) => c.addLesson(SectionId('section-1'), lesson('l2'))],
      ['removeLesson', (c: ReturnType<typeof archivedCourse>) => c.removeLesson(SectionId('section-1'), LessonId('lesson-1'))],
    ])('rejects %s', (_, change) => {
      const course = archivedCourse();

      expect(() => change(course)).toThrow(ArchivedCourseError);
      expect(course.title.value).toBe('Introducción a DDD');
    });
  });
});
