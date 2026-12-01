import { Global, Module } from '@nestjs/common';
import { validateEnvironment } from './environment';
import { EnvironmentService } from './environment.service';

/**
 * Validates the configuration when the application is created and exposes it through EnvironmentService.
 *
 * Validation runs in a factory, so it reads process.env when the application starts and not when this
 * file is imported. The .env file is loaded by src/main.ts (see loadEnvironment) before that.
 */
@Global()
@Module({
  providers: [
    {
      provide: EnvironmentService,
      useFactory: (): EnvironmentService => new EnvironmentService(validateEnvironment(process.env)),
    },
  ],
  exports: [EnvironmentService],
})
export class EnvironmentModule {}
