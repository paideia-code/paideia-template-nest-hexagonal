/**
 * Identifiers of the courses aggregate. Branded strings: the compiler rejects a LessonId where a CourseId is expected,
 * without the cost of a class. Values come from the IdGenerator port (UUIDs).
 */
export type CourseId = string & { readonly __brand: 'CourseId' };
export type SectionId = string & { readonly __brand: 'SectionId' };
export type LessonId = string & { readonly __brand: 'LessonId' };

export const CourseId = (value: string): CourseId => value as CourseId;
export const SectionId = (value: string): SectionId => value as SectionId;
export const LessonId = (value: string): LessonId => value as LessonId;
