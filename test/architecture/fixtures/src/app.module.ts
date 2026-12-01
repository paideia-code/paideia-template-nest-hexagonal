// VALID: the composition root may import every layer and any package.
import { Module } from '@nestjs/common';
import { SampleController } from './modules/sample/infrastructure/sample.controller';
import { PlatformValue } from './platform/platform-value';

@Module({ controllers: [SampleController], providers: [PlatformValue] })
export class AppModule {}
