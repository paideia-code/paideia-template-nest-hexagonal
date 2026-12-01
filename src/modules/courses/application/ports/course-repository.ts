import type { Course } from '../../domain/course';
import type { CourseStatus } from '../../domain/course-status';
import type { CourseId } from '../../domain/ids';

/**
 * Port (driven): repository of the Course aggregate. Loads and saves whole courses, syllabus included;
 * there is no way to save a section or a lesson on its own. Implemented in infrastructure.
 */
export interface CourseRepository {
  /** null when there is no course with that id, including ids that are not well formed. */
  findById(id: CourseId): Promise<Course | null>;
  /** All courses, or only those in `status`, oldest first. */
  findAll(status?: CourseStatus): Promise<Course[]>;
  /** Creates or replaces the course and its syllabus atomically. */
  save(course: Course): Promise<void>;
}
