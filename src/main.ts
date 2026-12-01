import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { InvalidConfigError, loadConfig } from './platform/config/config';

async function bootstrap(): Promise<void> {
  // Validated before creating the application, so a configuration error is reported as a plain message.
  const config = loadConfig();

  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(config.PORT);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof InvalidConfigError) {
    process.stderr.write(`${error.message}\n`);
  } else {
    console.error(error);
  }
  process.exit(1);
});
