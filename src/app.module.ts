import { Module } from '@nestjs/common';
import { CoursesModule } from './modules/courses/infrastructure/courses.module';
import { ConfigModule } from './platform/config/config.module';
import { DatabaseModule } from './platform/database/database.module';
import { HealthModule } from './platform/health/health.module';
import { HttpModule } from './platform/http/http.module';

@Module({
  imports: [ConfigModule, DatabaseModule, HttpModule, HealthModule, CoursesModule],
})
export class AppModule {}
