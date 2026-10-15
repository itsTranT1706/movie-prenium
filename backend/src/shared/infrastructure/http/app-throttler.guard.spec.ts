import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Throttle, ThrottlerModule } from '@nestjs/throttler';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppThrottlerGuard } from './app-throttler.guard';

@Controller('t')
class TestController {
  @Get('open')
  open() {
    return 'ok';
  }

  @Get('tight')
  @Throttle({ default: { limit: 2, ttl: 60_000 } })
  tight() {
    return 'ok';
  }
}

describe('AppThrottlerGuard', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.SERVER_API_KEY = 'server-key';
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 600 }])],
      controllers: [TestController],
      providers: [{ provide: APP_GUARD, useClass: AppThrottlerGuard }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('applies the generous default to normal routes', async () => {
    for (let i = 0; i < 5; i++) await request(app.getHttpServer()).get('/t/open').expect(200);
  });

  it('returns 429 once a tightened route exceeds its limit', async () => {
    const server = app.getHttpServer();
    await request(server).get('/t/tight').expect(200);
    await request(server).get('/t/tight').expect(200);
    await request(server).get('/t/tight').expect(429);
  });

  it('never limits our own web server (valid x-server-api-key)', async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < 6; i++) {
      await request(server).get('/t/tight').set('x-server-api-key', 'server-key').expect(200);
    }
  });

  it('does not trust a wrong key', async () => {
    const server = app.getHttpServer();
    await request(server).get('/t/tight').set('x-server-api-key', 'wrong').expect(429);
  });
});
