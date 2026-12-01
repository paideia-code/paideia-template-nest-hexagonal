import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { CourseSectionOrmEntity } from './course-section.orm-entity';

/** Persistence model of a lesson (table `course_lessons`). Deleted with its section. */
@Entity('course_lessons')
export class CourseLessonOrmEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column('uuid', { name: 'section_id' })
  sectionId!: string;

  /** Only declares the foreign key; rows are always read and written explicitly by the repository. */
  @ManyToOne(() => CourseSectionOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'section_id' })
  section?: CourseSectionOrmEntity;

  /** Order of the lesson in its section, from 0. */
  @Column('integer')
  position!: number;

  @Column('varchar', { length: 120 })
  title!: string;

  @Column('integer', { name: 'duration_minutes' })
  durationMinutes!: number;
}
