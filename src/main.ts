import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { InvalidEnvironmentError } from './platform/config/environment';
import { loadEnvironment } from './platform/config/load-environment';

async function bootstrap(): Promise<void> {
  // Validated before creating the application, so a configuration error is reported as a plain message.
  const environment = loadEnvironment();

  const app = await NestFactory.create(AppModule, { abortOnError: false });
  // Closes the database connection pool on SIGTERM/SIGINT.
  app.enableShutdownHooks();
  await app.listen(environment.PORT);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof InvalidEnvironmentError) {
    process.stderr.write(`${error.message}\n`);
  } else {
    console.error(error);
  }
  process.exit(1);
});
