import './instrument';
import { NestFactory, BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import { Catch, ArgumentsHost } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { maskServerError } from './shared/infrastructure/http/mask-server-error';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { setupApp } from './config/setup';
import * as Sentry from '@sentry/nestjs';

@Catch()
export class SentryFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    // Report the real error, but never send 5xx internals to clients in production.
    Sentry.captureException(exception);
    super.catch(
      maskServerError(exception, process.env.NODE_ENV === 'production'),
      host,
    );
  }
}


async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Behind Render's proxy, req.ip must be the client's IP or the rate limiter would see one shared IP.
  app.set('trust proxy', process.env.TRUST_PROXY ?? '1');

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
