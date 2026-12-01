/**
 * Lifecycle of a course. It only moves forward:
 *
 *   DRAFT --publish()--> PUBLISHED --archive()--> ARCHIVED
 *
 * DRAFT: being built, not in the catalog. PUBLISHED: in the catalog, still editable as long as it keeps
 * at least one lesson. ARCHIVED: read-only, out of the catalog.
 */
export const CourseStatus = {
  Draft: 'DRAFT',
  Published: 'PUBLISHED',
  Archived: 'ARCHIVED',
} as const;

export type CourseStatus = (typeof CourseStatus)[keyof typeof CourseStatus];

export const COURSE_STATUSES: readonly CourseStatus[] = Object.values(CourseStatus);
