import { Module, type Provider } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { CourseRepository } from '../application/ports/course-repository';
import type { IdGenerator } from '../application/ports/id-generator';
import { AddLesson } from '../application/use-cases/add-lesson';
import { AddSection } from '../application/use-cases/add-section';
import { ArchiveCourse } from '../application/use-cases/archive-course';
import { ChangeCoursePrice } from '../application/use-cases/change-course-price';
import { CreateCourse } from '../application/use-cases/create-course';
import { EditCourseDetails } from '../application/use-cases/edit-course-details';
import { GetCourse } from '../application/use-cases/get-course';
import { ListCourses } from '../application/use-cases/list-courses';
import { PublishCourse } from '../application/use-cases/publish-course';
import { RemoveLesson } from '../application/use-cases/remove-lesson';
import { CoursesController } from './http/courses.controller';
import { CourseLessonOrmEntity } from './persistence/course-lesson.orm-entity';
import { CourseSectionOrmEntity } from './persistence/course-section.orm-entity';
import { CourseOrmEntity } from './persistence/course.orm-entity';
import { TypeOrmCourseRepository } from './persistence/typeorm-course.repository';
import { UuidIdGenerator } from './uuid-id-generator';

/** Injection tokens of the ports: interfaces do not exist at runtime. */
const COURSE_REPOSITORY = Symbol('CourseRepository');
const ID_GENERATOR = Symbol('IdGenerator');

/** Use cases are plain classes: the module builds them with their ports (the composition root of the context). */
const withRepository = <T>(useCase: new (courses: CourseRepository) => T): Provider => ({
  provide: useCase,
  useFactory: (courses: CourseRepository) => new useCase(courses),
  inject: [COURSE_REPOSITORY],
});

const withRepositoryAndIds = <T>(useCase: new (courses: CourseRepository, ids: IdGenerator) => T): Provider => ({
  provide: useCase,
  useFactory: (courses: CourseRepository, ids: IdGenerator) => new useCase(courses, ids),
  inject: [COURSE_REPOSITORY, ID_GENERATOR],
});

@Module({
  imports: [TypeOrmModule.forFeature([CourseOrmEntity, CourseSectionOrmEntity, CourseLessonOrmEntity])],
  controllers: [CoursesController],
  providers: [
    { provide: COURSE_REPOSITORY, useClass: TypeOrmCourseRepository },
    { provide: ID_GENERATOR, useClass: UuidIdGenerator },
    withRepositoryAndIds(CreateCourse),
    withRepositoryAndIds(AddSection),
    withRepositoryAndIds(AddLesson),
    withRepository(EditCourseDetails),
    withRepository(ChangeCoursePrice),
    withRepository(RemoveLesson),
    withRepository(PublishCourse),
    withRepository(ArchiveCourse),
    withRepository(GetCourse),
    withRepository(ListCourses),
  ],
})
export class CoursesModule {}
