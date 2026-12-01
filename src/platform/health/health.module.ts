import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnvironmentService } from '../config/environment.service';
import { createHealthDataSourceOptions, HEALTH_DATA_SOURCE } from './health-data-source';
import { HealthController } from './health.controller';

@Module({
  imports: [
    TerminusModule,
    TypeOrmModule.forRootAsync({
      name: HEALTH_DATA_SOURCE,
      inject: [EnvironmentService],
      useFactory: (environment: EnvironmentService) => createHealthDataSourceOptions(environment.get('DATABASE_URL')),
    }),
  ],
  controllers: [HealthController],
})
export class HealthModule {}
