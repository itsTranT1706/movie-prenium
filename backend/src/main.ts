import './instrument';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './config/setup';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  setupApp(app);
  const port = app.get(ConfigService).get<number>('app.port', 3001);
  await app.listen(port);
  new Logger('Bootstrap').log(`Listening on port ${port}`);
}

void bootstrap();
