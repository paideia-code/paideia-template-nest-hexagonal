import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { CourseOrmEntity } from './course.orm-entity';

/** Persistence model of a section (table `course_sections`). Deleted with its course. */
@Entity('course_sections')
export class CourseSectionOrmEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column('uuid', { name: 'course_id' })
  courseId!: string;

  /** Only declares the foreign key; rows are always read and written explicitly by the repository. */
  @ManyToOne(() => CourseOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course?: CourseOrmEntity;

  /** Order of the section in the syllabus, from 0. */
  @Column('integer')
  position!: number;

  @Column('varchar', { length: 120 })
  title!: string;
}
