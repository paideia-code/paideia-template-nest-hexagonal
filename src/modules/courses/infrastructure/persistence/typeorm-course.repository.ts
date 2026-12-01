import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import type { CourseRepository } from '../../application/ports/course-repository';
import type { Course } from '../../domain/course';
import type { CourseStatus } from '../../domain/course-status';
import type { CourseId } from '../../domain/ids';
import { CourseLessonOrmEntity } from './course-lesson.orm-entity';
import { CourseSectionOrmEntity } from './course-section.orm-entity';
import { CourseOrmEntity } from './course.orm-entity';
import { CourseMapper } from './course.mapper';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Adapter of CourseRepository on PostgreSQL with TypeORM. */
@Injectable()
export class TypeOrmCourseRepository implements CourseRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findById(id: CourseId): Promise<Course | null> {
    // PostgreSQL fails comparing a uuid column with a malformed value: such an id simply does not exist.
    if (!UUID.test(id)) {
      return null;
    }
    const course = await this.dataSource.getRepository(CourseOrmEntity).findOneBy({ id });
    if (!course) {
      return null;
    }
    const [loaded] = await this.withSyllabus([course]);
    return loaded;
  }

  async findAll(status?: CourseStatus): Promise<Course[]> {
    const courses = await this.dataSource.getRepository(CourseOrmEntity).find({
      where: status ? { status } : {},
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return this.withSyllabus(courses);
  }

  /**
   * Saves the whole aggregate in one transaction: upserts the course, then replaces its syllabus
   * (deleting the sections also deletes their lessons). Simple and independent of what changed.
   */
  async save(course: Course): Promise<void> {
    const rows = CourseMapper.toRows(course);
    await this.dataSource.transaction(async (manager) => {
      await manager.upsert(CourseOrmEntity, rows.course, ['id']);
      await manager.delete(CourseSectionOrmEntity, { courseId: rows.course.id });
      if (rows.sections.length > 0) {
        await manager.insert(CourseSectionOrmEntity, rows.sections);
      }
      if (rows.lessons.length > 0) {
        await manager.insert(CourseLessonOrmEntity, rows.lessons);
      }
    });
  }

  /** Loads the sections and lessons of several courses with two queries. */
  private async withSyllabus(courses: CourseOrmEntity[]): Promise<Course[]> {
    if (courses.length === 0) {
      return [];
    }
    const sections = await this.dataSource.getRepository(CourseSectionOrmEntity).find({
      where: { courseId: In(courses.map((course) => course.id)) },
      order: { position: 'ASC' },
    });
    const lessons =
      sections.length === 0
        ? []
        : await this.dataSource.getRepository(CourseLessonOrmEntity).find({
            where: { sectionId: In(sections.map((section) => section.id)) },
            order: { position: 'ASC' },
          });
    return courses.map((course) => CourseMapper.toDomain(course, sections, lessons));
  }
}
