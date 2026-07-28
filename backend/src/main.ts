import './instrument';
import { NestFactory, BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import { Catch, ArgumentsHost } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { setupApp } from './config/setup';
import * as Sentry from '@sentry/nestjs';

@Catch()
export class SentryFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    Sentry.captureException(exception);
    super.catch(exception, host);
  }
}


async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Setup application configuration (CORS, Pipes, etc.)
  setupApp(app);

  // Setup Sentry Error Handler
  app.useGlobalFilters(new SentryFilter(app.getHttpAdapter()));

  const configService = app.get(ConfigService);
  const port = configService.get<number>('app.port', 3001);

  // Enable shutdown hooks to properly close database connections (Prisma) on reload
  app.enableShutdownHooks();

  await app.listen(port);
  console.log(`🚀 Backend running on http://localhost:${port}`);
}
bootstrap();
