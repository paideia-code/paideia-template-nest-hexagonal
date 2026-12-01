import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../../../../platform/http/zod-validation.pipe';
import type { CourseOutput } from '../../application/course-output';
import { AddLesson } from '../../application/use-cases/add-lesson';
import { AddSection } from '../../application/use-cases/add-section';
import { ArchiveCourse } from '../../application/use-cases/archive-course';
import { ChangeCoursePrice } from '../../application/use-cases/change-course-price';
import { CreateCourse } from '../../application/use-cases/create-course';
import { EditCourseDetails } from '../../application/use-cases/edit-course-details';
import { GetCourse } from '../../application/use-cases/get-course';
import { ListCourses } from '../../application/use-cases/list-courses';
import { PublishCourse } from '../../application/use-cases/publish-course';
import { RemoveLesson } from '../../application/use-cases/remove-lesson';
import {
  type AddLessonBody,
  type AddSectionBody,
  type ChangePriceBody,
  type CreateCourseBody,
  type EditCourseBody,
  type ListCoursesQuery,
  addLessonBody,
  addSectionBody,
  changePriceBody,
  createCourseBody,
  editCourseBody,
  listCoursesQuery,
} from './course.schemas';

/**
 * Driving adapter: REST API of the courses context. Each route validates the request shape,
 * calls one use case and answers with the course. Commands are named after the business (publish, archive)
 * instead of a generic status update. Domain errors are translated by platform/http.
 */
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly createCourse: CreateCourse,
    private readonly editCourseDetails: EditCourseDetails,
    private readonly changeCoursePrice: ChangeCoursePrice,
    private readonly addSection: AddSection,
    private readonly addLesson: AddLesson,
    private readonly removeLesson: RemoveLesson,
    private readonly publishCourse: PublishCourse,
    private readonly archiveCourse: ArchiveCourse,
    private readonly getCourse: GetCourse,
    private readonly listCourses: ListCourses,
  ) {}

  @Post()
  async create(@Body(new ZodValidationPipe(createCourseBody)) body: CreateCourseBody): Promise<CourseOutput> {
    return this.createCourse.execute(body);
  }

  @Get()
  async list(@Query(new ZodValidationPipe(listCoursesQuery)) query: ListCoursesQuery): Promise<CourseOutput[]> {
    return this.listCourses.execute(query);
  }

  @Get(':id')
  async get(@Param('id') courseId: string): Promise<CourseOutput> {
    return this.getCourse.execute({ courseId });
  }

  @Patch(':id')
  async edit(@Param('id') courseId: string, @Body(new ZodValidationPipe(editCourseBody)) body: EditCourseBody): Promise<CourseOutput> {
    return this.editCourseDetails.execute({ courseId, ...body });
  }

  @Put(':id/price')
  async changePrice(@Param('id') courseId: string, @Body(new ZodValidationPipe(changePriceBody)) price: ChangePriceBody): Promise<CourseOutput> {
    return this.changeCoursePrice.execute({ courseId, price });
  }

  @Post(':id/sections')
  async addSectionTo(@Param('id') courseId: string, @Body(new ZodValidationPipe(addSectionBody)) body: AddSectionBody): Promise<CourseOutput> {
    return this.addSection.execute({ courseId, ...body });
  }

  @Post(':id/sections/:sectionId/lessons')
  async addLessonTo(@Param('id') courseId: string, @Param('sectionId') sectionId: string, @Body(new ZodValidationPipe(addLessonBody)) body: AddLessonBody): Promise<CourseOutput> {
    return this.addLesson.execute({ courseId, sectionId, ...body });
  }

  @Delete(':id/sections/:sectionId/lessons/:lessonId')
  async removeLessonFrom(@Param('id') courseId: string, @Param('sectionId') sectionId: string, @Param('lessonId') lessonId: string): Promise<CourseOutput> {
    return this.removeLesson.execute({ courseId, sectionId, lessonId });
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  async publish(@Param('id') courseId: string): Promise<CourseOutput> {
    return this.publishCourse.execute({ courseId });
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  async archive(@Param('id') courseId: string): Promise<CourseOutput> {
    return this.archiveCourse.execute({ courseId });
  }
}
