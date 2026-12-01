import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnvironmentService } from '../config/environment.service';
import { createDatabaseOptions } from './database-options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [EnvironmentService],
      useFactory: (environment: EnvironmentService) => createDatabaseOptions(environment.get('DATABASE_URL')),
    }),
  ],
})
export class DatabaseModule {}
