import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { setupApp } from './config/setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Setup application configuration (CORS, Pipes, etc.)
  setupApp(app);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('app.port', 3001);

  // Enable shutdown hooks to properly close database connections (Prisma) on reload
  app.enableShutdownHooks();

  await app.listen(port);
  console.log(`🚀 Backend running on http://localhost:${port}`);
}
bootstrap();
