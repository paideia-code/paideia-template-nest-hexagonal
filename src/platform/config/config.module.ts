import { Global, Module } from '@nestjs/common';
import { CONFIG, loadConfig } from './config';

/** Exposes the validated Config under the CONFIG token. Never read process.env directly. */
@Global()
@Module({
  providers: [{ provide: CONFIG, useFactory: () => loadConfig() }],
  exports: [CONFIG],
})
export class ConfigModule {}
