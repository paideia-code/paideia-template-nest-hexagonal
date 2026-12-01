import { Course } from '../domain/course';
import type { CourseStatus } from '../domain/course-status';
import type { CourseId } from '../domain/ids';
import type { CourseRepository } from './ports/course-repository';
import type { IdGenerator } from './ports/id-generator';

/** In-memory adapters for use case tests. Only imported from *.spec.ts files. */

/** Stores copies, like a database would: changing a loaded course without save() changes nothing. */
export class InMemoryCourseRepository implements CourseRepository {
  private readonly courses = new Map<string, Course>();

  findById(id: CourseId): Promise<Course | null> {
    const course = this.courses.get(id);
    return Promise.resolve(course ? copy(course) : null);
  }

  findAll(status?: CourseStatus): Promise<Course[]> {
    const all = [...this.courses.values()].filter((course) => status === undefined || course.status === status);
    return Promise.resolve(all.map(copy));
  }

  save(course: Course): Promise<void> {
    this.courses.set(course.id, copy(course));
    return Promise.resolve();
  }
}

function copy(course: Course): Course {
  // Sections, lessons and value objects are immutable, so sharing them is safe.
  const { id, title, description, price, status, sections } = course;
  return Course.reconstitute({ id, title, description, price, status, sections });
}

/** Ids "id-1", "id-2", ... */
export class SequentialIdGenerator implements IdGenerator {
  private next = 1;

  nextId(): string {
    return `id-${this.next++}`;
  }
}
