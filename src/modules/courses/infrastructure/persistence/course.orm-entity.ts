import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** Persistence model of a course (table `courses`). Not the domain Course: the mapper translates between them. */
@Entity('courses')
export class CourseOrmEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column('varchar', { length: 120 })
  title!: string;

  @Column('text')
  description!: string;

  @Column('integer', { name: 'price_cents' })
  priceCents!: number;

  @Column('char', { name: 'price_currency', length: 3 })
  priceCurrency!: string;

  @Column('varchar', { length: 16 })
  status!: string;

  /** Only to list courses oldest first. */
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
