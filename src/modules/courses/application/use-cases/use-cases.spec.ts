import { CourseNotFoundError, CourseWithoutContentError, InvalidPriceError } from '../../domain/course-errors';
import { CourseStatus } from '../../domain/course-status';
import { CourseId } from '../../domain/ids';
import { InMemoryCourseRepository, SequentialIdGenerator } from '../testing.fixtures';
import { AddLesson } from './add-lesson';
import { AddSection } from './add-section';
import { ArchiveCourse } from './archive-course';
import { ChangeCoursePrice } from './change-course-price';
import { CreateCourse } from './create-course';
import { EditCourseDetails } from './edit-course-details';
import { GetCourse } from './get-course';
import { ListCourses } from './list-courses';
import { PublishCourse } from './publish-course';
import { RemoveLesson } from './remove-lesson';

const PRICE = { amount: 19.99, currency: 'USD' };

function setup() {
  const courses = new InMemoryCourseRepository();
  const ids = new SequentialIdGenerator();
  const useCases = {
    createCourse: new CreateCourse(courses, ids),
    editCourseDetails: new EditCourseDetails(courses),
    changeCoursePrice: new ChangeCoursePrice(courses),
    addSection: new AddSection(courses, ids),
    addLesson: new AddLesson(courses, ids),
    removeLesson: new RemoveLesson(courses),
    publishCourse: new PublishCourse(courses),
    archiveCourse: new ArchiveCourse(courses),
    getCourse: new GetCourse(courses),
    listCourses: new ListCourses(courses),
  };

  /** A saved course with one section ("id-2") and one lesson ("id-3"). */
  async function courseWithLesson(): Promise<string> {
    const { id } = await useCases.createCourse.execute({ title: 'DDD', price: PRICE });
    const withSection = await useCases.addSection.execute({ courseId: id, title: 'Fundamentos' });
    await useCases.addLesson.execute({ courseId: id, sectionId: withSection.sections[0].id, title: 'Agregados', durationMinutes: 12 });
    return id;
  }

  return { courses, ...useCases, courseWithLesson };
}

describe('courses use cases', () => {
  it('CreateCourse saves a draft with a generated id', async () => {
    const { createCourse, courses } = setup();

    const output = await createCourse.execute({ title: ' DDD ', description: 'Táctico', price: PRICE });

    // Plain data, not the aggregate: toStrictEqual fails on a class instance.
    expect(output).toStrictEqual({ id: 'id-1', title: 'DDD', description: 'Táctico', price: PRICE, status: CourseStatus.Draft, sections: [] });
    const saved = await courses.findById(CourseId('id-1'));
    expect(saved?.status).toBe(CourseStatus.Draft);
    expect(saved?.title.value).toBe('DDD');
    expect(saved?.description).toBe('Táctico');
  });

  it('CreateCourse lets the domain reject an invalid price and saves nothing', async () => {
    const { createCourse, listCourses } = setup();

    await expect(createCourse.execute({ title: 'DDD', price: { amount: -1, currency: 'USD' } })).rejects.toThrow(InvalidPriceError);
    expect(await listCourses.execute({})).toEqual([]);
  });

  it('EditCourseDetails changes only the fields it receives', async () => {
    const { createCourse, editCourseDetails, getCourse } = setup();
    const { id } = await createCourse.execute({ title: 'DDD', description: 'Táctico', price: PRICE });

    await editCourseDetails.execute({ courseId: id, title: 'DDD en la práctica' });

    const course = await getCourse.execute({ courseId: id });
    expect(course.title).toBe('DDD en la práctica');
    expect(course.description).toBe('Táctico');
  });

  it('ChangeCoursePrice saves the new price', async () => {
    const { createCourse, changeCoursePrice, getCourse } = setup();
    const { id } = await createCourse.execute({ title: 'DDD', price: PRICE });

    await changeCoursePrice.execute({ courseId: id, price: { amount: 9.99, currency: 'USD' } });

    expect((await getCourse.execute({ courseId: id })).price.amount).toBe(9.99);
  });

  it('AddSection and AddLesson build the syllabus with generated ids', async () => {
    const { courseWithLesson, getCourse } = setup();
    const id = await courseWithLesson();

    const [section] = (await getCourse.execute({ courseId: id })).sections;
    expect(section.id).toBe('id-2');
    expect(section.lessons.map((lesson) => [lesson.id, lesson.title, lesson.durationMinutes])).toEqual([['id-3', 'Agregados', 12]]);
  });

  it('RemoveLesson saves the syllabus without the lesson', async () => {
    const { courseWithLesson, removeLesson, getCourse } = setup();
    const id = await courseWithLesson();

    await removeLesson.execute({ courseId: id, sectionId: 'id-2', lessonId: 'id-3' });

    expect((await getCourse.execute({ courseId: id })).sections[0].lessons).toEqual([]);
  });

  it('PublishCourse and ArchiveCourse save the new status', async () => {
    const { courseWithLesson, publishCourse, archiveCourse, getCourse } = setup();
    const id = await courseWithLesson();

    await publishCourse.execute({ courseId: id });
    expect((await getCourse.execute({ courseId: id })).status).toBe(CourseStatus.Published);

    await archiveCourse.execute({ courseId: id });
    expect((await getCourse.execute({ courseId: id })).status).toBe(CourseStatus.Archived);
  });

  it('a rejected command does not save the course', async () => {
    const { createCourse, publishCourse, getCourse } = setup();
    const { id } = await createCourse.execute({ title: 'DDD', price: PRICE });

    await expect(publishCourse.execute({ courseId: id })).rejects.toThrow(CourseWithoutContentError);
    expect((await getCourse.execute({ courseId: id })).status).toBe(CourseStatus.Draft);
  });

  it.each([
    ['GetCourse', (s: ReturnType<typeof setup>) => s.getCourse.execute({ courseId: 'missing' })],
    ['EditCourseDetails', (s: ReturnType<typeof setup>) => s.editCourseDetails.execute({ courseId: 'missing', title: 'X' })],
    ['ChangeCoursePrice', (s: ReturnType<typeof setup>) => s.changeCoursePrice.execute({ courseId: 'missing', price: PRICE })],
    ['AddSection', (s: ReturnType<typeof setup>) => s.addSection.execute({ courseId: 'missing', title: 'X' })],
    ['AddLesson', (s: ReturnType<typeof setup>) => s.addLesson.execute({ courseId: 'missing', sectionId: 's', title: 'X', durationMinutes: 1 })],
    ['RemoveLesson', (s: ReturnType<typeof setup>) => s.removeLesson.execute({ courseId: 'missing', sectionId: 's', lessonId: 'l' })],
    ['PublishCourse', (s: ReturnType<typeof setup>) => s.publishCourse.execute({ courseId: 'missing' })],
    ['ArchiveCourse', (s: ReturnType<typeof setup>) => s.archiveCourse.execute({ courseId: 'missing' })],
  ])('%s fails with CourseNotFoundError for an unknown id', async (_, run) => {
    await expect(run(setup())).rejects.toThrow(CourseNotFoundError);
  });

  it('ListCourses filters by status', async () => {
    const { createCourse, courseWithLesson, publishCourse, listCourses } = setup();
    await createCourse.execute({ title: 'Borrador', price: PRICE });
    const publishedId = await courseWithLesson();
    await publishCourse.execute({ courseId: publishedId });

    expect((await listCourses.execute({ status: CourseStatus.Published })).map((course) => course.id)).toEqual([publishedId]);
    expect(await listCourses.execute({})).toHaveLength(2);
  });
});
