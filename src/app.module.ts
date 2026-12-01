import { Module } from '@nestjs/common';
import { EnvironmentModule } from './platform/config/environment.module';
import { DatabaseModule } from './platform/database/database.module';
import { HealthModule } from './platform/health/health.module';
import { HttpPlatformModule } from './platform/http/http-platform.module';

@Module({
  imports: [EnvironmentModule, DatabaseModule, HttpPlatformModule, HealthModule],
})
export class AppModule {}
