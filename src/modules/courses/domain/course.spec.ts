import { Course } from './course';
import { LessonNotFoundError, SectionNotFoundError } from './course-errors';
import { draftCourse, draftCourseWithLessons, lesson } from './course.fixtures';
import { CourseStatus } from './course-status';
import { CourseTitle } from './course-title';
import { CourseId, LessonId, SectionId } from './ids';
import { Money } from './money';

const titles = (course: Course) => course.sections.map((section) => section.title.value);

/** specs/courses/authoring */
describe('Course (authoring)', () => {
  it('is created as a draft with an empty syllabus', () => {
    const course = Course.create({ id: CourseId('c1'), title: CourseTitle.create('DDD'), description: undefined, price: Money.create(0, 'USD') });

    expect(course.status).toBe(CourseStatus.Draft);
    expect(course.sections).toEqual([]);
    expect(course.description).toBe('');
  });

  it('changes its title, description and price', () => {
    const course = draftCourse();

    course.rename(CourseTitle.create('DDD en la práctica'));
    course.describe('Agregados e invariantes');
    course.changePrice(Money.create(9.99, 'USD'));

    expect(course.title.value).toBe('DDD en la práctica');
    expect(course.description).toBe('Agregados e invariantes');
    expect(course.price.equals(Money.create(9.99, 'USD'))).toBe(true);
  });

  it('keeps sections in the order they were added', () => {
    const course = draftCourse();

    course.addSection(SectionId('s1'), CourseTitle.create('Fundamentos'));
    course.addSection(SectionId('s2'), CourseTitle.create('Agregados'));

    expect(titles(course)).toEqual(['Fundamentos', 'Agregados']);
  });

  it('keeps lessons in the order they were added', () => {
    const course = draftCourseWithLessons('l1', 'l2', 'l3');

    expect(course.sections[0].lessons.map((l) => l.id)).toEqual(['l1', 'l2', 'l3']);
  });

  it('removes a lesson', () => {
    const course = draftCourseWithLessons('l1', 'l2');

    course.removeLesson(SectionId('section-1'), LessonId('l1'));

    expect(course.sections[0].lessons.map((l) => l.id)).toEqual(['l2']);
  });

  it('rejects a lesson for a section it does not have', () => {
    expect(() => draftCourse().addLesson(SectionId('missing'), lesson('l1'))).toThrow(SectionNotFoundError);
  });

  it('rejects removing a lesson it does not have', () => {
    expect(() => draftCourseWithLessons('l1').removeLesson(SectionId('section-1'), LessonId('missing'))).toThrow(LessonNotFoundError);
  });

  it('does not let a section be changed behind its back', () => {
    const course = draftCourseWithLessons('l1');

    course.sections[0].withLesson(lesson('l2'));

    expect(course.sections[0].lessons).toHaveLength(1);
  });
});
