import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import { ApiExceptionFilter } from '@/shared/infrastructure/http/api-exception.filter';

const BODY_LIMIT = '1mb';

/**
 * How many proxies stand in front of us. It must reach Express as a number: the text "1" means "trust the address
 * 0.0.0.1", which makes every visitor share the proxy's address, its rate limit and its place in the playback log.
 */
export function trustProxy(value = process.env.TRUST_PROXY): number | string {
  if (!value?.trim()) return 1;
  return /^\d+$/.test(value.trim()) ? Number(value) : value.trim();
}

/** Everything main.ts and the end-to-end tests share, so the tests exercise the real thing. */
export function setupApp(app: NestExpressApplication): void {
  app.set('trust proxy', trustProxy());
  // The web reads this API from another origin, so resources stay loadable cross-origin.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(json({ limit: BODY_LIMIT }));
  app.use(urlencoded({ limit: BODY_LIMIT, extended: true }));
  app.use(cookieParser());
  app.use(compression());
  app.enableCors({ origin: app.get(ConfigService).get<string[]>('app.corsOrigins'), credentials: true });

  // Unknown fields are dropped, not refused: older clients send some that are no longer used.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new ApiExceptionFilter(app.getHttpAdapter()));

  // No prefix: this is the address the host pings to wake the server.
  app
    .getHttpAdapter()
    .getInstance()
    .get('/health', (_req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
}
