import { z } from 'zod';
import { CourseStatus } from '../../domain/course-status';

/**
 * Shape of the requests (types and presence only). Business rules, such as the title length or a price
 * of at least 0, are checked by the domain and answer 422; repeating them here would duplicate them.
 */

const price = z.object({ amount: z.number(), currency: z.string() });

export const createCourseBody = z.object({ title: z.string(), description: z.string().optional(), price });
export type CreateCourseBody = z.infer<typeof createCourseBody>;

export const editCourseBody = z.object({ title: z.string().optional(), description: z.string().optional() });
export type EditCourseBody = z.infer<typeof editCourseBody>;

export const changePriceBody = price;
export type ChangePriceBody = z.infer<typeof changePriceBody>;

export const addSectionBody = z.object({ title: z.string() });
export type AddSectionBody = z.infer<typeof addSectionBody>;

export const addLessonBody = z.object({ title: z.string(), durationMinutes: z.number() });
export type AddLessonBody = z.infer<typeof addLessonBody>;

export const listCoursesQuery = z.object({ status: z.enum(CourseStatus).optional() });
export type ListCoursesQuery = z.infer<typeof listCoursesQuery>;
