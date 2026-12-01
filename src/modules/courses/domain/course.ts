import { ArchivedCourseError, CourseWithoutContentError, InvalidCourseTransitionError, SectionNotFoundError } from './course-errors';
import { CourseStatus } from './course-status';
import type { CourseTitle } from './course-title';
import type { CourseId, LessonId, SectionId } from './ids';
import type { Lesson } from './lesson';
import type { Money } from './money';
import { Section } from './section';

export interface CourseProps {
  id: CourseId;
  title: CourseTitle;
  description: string;
  price: Money;
  status: CourseStatus;
  sections: readonly Section[];
}

/**
 * Aggregate root of the courses context: a course with its syllabus (sections with lessons).
 *
 * It is the only way in: sections and lessons change through its methods, which protect the invariants:
 * - a published course has at least one lesson, when it is published and for as long as it stays published;
 * - the lifecycle only moves forward (see CourseStatus);
 * - an archived course is read-only.
 *
 * One command changes one Course, and the repository saves it whole.
 */
export class Course {
  private constructor(private readonly props: CourseProps) {}

  /** A new course: a draft with an empty syllabus. */
  static create(input: { id: CourseId; title: CourseTitle; description?: string; price: Money }): Course {
    return new Course({ ...input, description: input.description ?? '', status: CourseStatus.Draft, sections: [] });
  }

  /** Rebuilds a stored course. Not a business operation: it applies no rules, the stored state already passed them. */
  static reconstitute(props: CourseProps): Course {
    return new Course(props);
  }

  get id(): CourseId {
    return this.props.id;
  }

  get title(): CourseTitle {
    return this.props.title;
  }

  get description(): string {
    return this.props.description;
  }

  get price(): Money {
    return this.props.price;
  }

  get status(): CourseStatus {
    return this.props.status;
  }

  get sections(): readonly Section[] {
    return this.props.sections;
  }

  rename(title: CourseTitle): void {
    this.ensureEditable();
    this.props.title = title;
  }

  describe(description: string): void {
    this.ensureEditable();
    this.props.description = description;
  }

  changePrice(price: Money): void {
    this.ensureEditable();
    this.props.price = price;
  }

  addSection(id: SectionId, title: CourseTitle): void {
    this.ensureEditable();
    this.props.sections = [...this.props.sections, new Section(id, title)];
  }

  addLesson(sectionId: SectionId, lesson: Lesson): void {
    this.ensureEditable();
    this.replaceSection(this.sectionById(sectionId).withLesson(lesson));
  }

  removeLesson(sectionId: SectionId, lessonId: LessonId): void {
    this.ensureEditable();
    const sections = this.withSection(this.sectionById(sectionId).withoutLesson(lessonId));
    // The invariant holds while published, not only when publishing.
    if (this.props.status === CourseStatus.Published && !Course.hasLessons(sections)) {
      throw new CourseWithoutContentError(this.id);
    }
    this.props.sections = sections;
  }

  publish(): void {
    this.ensureCanTransition(CourseStatus.Draft, CourseStatus.Published);
    if (!Course.hasLessons(this.props.sections)) {
      throw new CourseWithoutContentError(this.id);
    }
    this.props.status = CourseStatus.Published;
  }

  archive(): void {
    this.ensureCanTransition(CourseStatus.Published, CourseStatus.Archived);
    this.props.status = CourseStatus.Archived;
  }

  /** Throws unless the course is in `from`; the caller sets `to` once its own rules pass. */
  private ensureCanTransition(from: CourseStatus, to: CourseStatus): void {
    if (this.props.status !== from) {
      throw new InvalidCourseTransitionError(this.id, this.props.status, to);
    }
  }

  private ensureEditable(): void {
    if (this.props.status === CourseStatus.Archived) {
      throw new ArchivedCourseError(this.id);
    }
  }

  private sectionById(sectionId: SectionId): Section {
    const section = this.props.sections.find((candidate) => candidate.id === sectionId);
    if (!section) {
      throw new SectionNotFoundError(sectionId);
    }
    return section;
  }

  private replaceSection(section: Section): void {
    this.props.sections = this.withSection(section);
  }

  private withSection(section: Section): Section[] {
    return this.props.sections.map((candidate) => (candidate.id === section.id ? section : candidate));
  }

  private static hasLessons(sections: readonly Section[]): boolean {
    return sections.some((section) => section.lessons.length > 0);
  }
}
