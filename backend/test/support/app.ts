import { CreateBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { ConsoleLogger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { randomInt, randomUUID } from 'crypto';
import { AddressInfo } from 'net';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { setupApp } from '@/config/setup';
import { TEXT_EMBEDDER } from '@/modules/movie/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { FakeCms } from './fake-cms';
import { freshDatabase } from './fresh-database';

export const API = '/api/v1';
export const PASSWORD = 'mat-khau-test-123';

export interface TestUser {
  id: string;
  email: string;
  token: string;
  refreshCookie: string;
  /** Requests as this user, from an address of its own so per-IP limits do not mix users up. */
  get: (path: string) => request.Test;
  post: (path: string, body?: object) => request.Test;
  patch: (path: string, body?: object) => request.Test;
  put: (path: string, body?: object) => request.Test;
  delete: (path: string, body?: object) => request.Test;
}

type Role = 'FREE' | 'PRO' | 'ADMIN';

/** The real application on a real port, backed by the local containers, a fake CMS and a fake embedding model. */
export class TestApp {
  readonly embed = jest.fn(() => Promise.resolve(Array.from({ length: 768 }, () => 0.1)));
  prisma: PrismaService;
  url: string;

  private constructor(
    readonly nest: NestExpressApplication,
    readonly cms: FakeCms,
  ) {}

  static async start({ database = true, logs = false } = {}): Promise<TestApp> {
    if (database) await freshDatabase();
    await createBucket();
    const cms = new FakeCms();
    process.env.CMS_BASE_URL = await cms.start();

    const embed = jest.fn(() => Promise.resolve(Array.from({ length: 768 }, () => 0.1)));
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TEXT_EMBEDDER)
      .useValue({ embedText: embed })
      .compile();
    const nest = moduleRef.createNestApplication<NestExpressApplication>({
      // The testing module replaces a missing logger with one that prints errors only.
      logger: logs || process.env.E2E_LOGS ? new ConsoleLogger() : ['fatal'],
    });
    setupApp(nest);
    await nest.listen(0, '127.0.0.1');

    const app = new TestApp(nest, cms);
    Object.assign(app, { embed });
    app.prisma = nest.get(PrismaService);
    const { port } = nest.getHttpServer().address() as AddressInfo;
    app.url = `http://127.0.0.1:${port}`;
    return app;
  }

  async stop(): Promise<void> {
    await this.nest.close();
    await this.cms.stop();
  }

  anonymous(ip = randomIp()) {
    const agent = (method: 'get' | 'post', path: string) =>
      request(this.url)
        [method](API + path)
        .set('X-Forwarded-For', ip);
    return {
      get: (path: string) => agent('get', path),
      post: (path: string, body?: object) => agent('post', path).send(body),
    };
  }

  /** Registers, applies [role] in the database, then signs in so the session carries it. */
  async user(role: Role = 'FREE', ip = randomIp()): Promise<TestUser> {
    const email = `u-${randomUUID()}@example.test`;
    const anonymous = this.anonymous(ip);
    const registered = await anonymous
      .post('/auth/register', { email, password: PASSWORD, name: 'Người thử' })
      .expect(201);
    const id = (registered.body as { data: { user: { id: string } } }).data.user.id;
    if (role !== 'FREE') {
      await this.prisma.user.update({
        where: { id },
        data: role === 'PRO' ? { tier: 'PRO' } : { role: 'ADMIN' },
      });
    }
    return this.login(email, id, ip);
  }

  async login(email: string, id: string, ip = randomIp()): Promise<TestUser> {
    const res = await this.anonymous(ip)
      .post('/auth/login', { email, password: PASSWORD, rememberMe: true })
      .expect(200);
    const token = (res.body as { data: { accessToken: string } }).data.accessToken;
    const refreshCookie = res.get('Set-Cookie')![0].split(';')[0];
    const call = (method: 'get' | 'post' | 'patch' | 'put' | 'delete') => (path: string, body?: object) => {
      const req = request(this.url)
        [method](API + path)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Forwarded-For', ip);
      return body ? req.send(body) : req;
    };
    return {
      id,
      email,
      token,
      refreshCookie,
      get: call('get'),
      post: call('post'),
      patch: call('patch'),
      put: call('put'),
      delete: call('delete'),
    };
  }

  movie(slug: string, data: object = {}) {
    return this.prisma.movie.create({
      data: {
        slug,
        title: `Phim ${slug}`,
        provider: 'kkphim',
        genres: [],
        backdrops: [],
        posters: [],
        ...data,
      },
    });
  }
}

export const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

async function createBucket(): Promise<void> {
  const s3 = new S3Client({
    endpoint: process.env.B2_ENDPOINT,
    region: process.env.B2_REGION,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.B2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.B2_SECRET_ACCESS_KEY!,
    },
  });
  await s3.send(new CreateBucketCommand({ Bucket: process.env.B2_BUCKET })).catch((error: Error) => {
    if (!/BucketAlready/.test(error.name)) throw error;
  });
}
