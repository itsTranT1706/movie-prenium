import { Socket } from 'net';
import { databaseUrl } from './database';

/**
 * Runs before every db and e2e test file, before any source file is loaded. NODE_ENV=test also makes ConfigModule ignore
 * `.env`, so nothing here can reach a real service with real keys.
 */
export const TEST_DB = `t_worker_${process.env.JEST_WORKER_ID ?? '1'}`;

const values: Record<string, string> = {
  NODE_ENV: 'test',
  DATABASE_URL: databaseUrl(TEST_DB),
  JWT_SECRET: 'test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret',
  JWT_EXPIRES_IN: '1h',
  SERVER_API_KEY: 'test-server-key',
  WATERMARK_SECRET: 'test-watermark-secret',
  CORS_ORIGINS: 'http://localhost:3000',
  FRONTEND_URL: 'http://localhost:3000',
  UPSTASH_REDIS_REST_URL: 'http://127.0.0.1:58079',
  UPSTASH_REDIS_REST_TOKEN: 'local-token',
  QDRANT_URL: 'http://127.0.0.1:56333',
  QDRANT_API_KEY: 'local',
  B2_ENDPOINT: 'http://127.0.0.1:59000',
  B2_REGION: 'us-east-1',
  B2_ACCESS_KEY_ID: 'phephim',
  B2_SECRET_ACCESS_KEY: 'phephim-local',
  B2_BUCKET: 'phephim',
  B2_PUBLIC_URL: 'http://127.0.0.1:59000/phephim',
  CMS_SERVICE_KEY: 'test-cms-key',
  ENABLE_CRON_JOBS: 'false',
};
/**
 * Prisma Client reads `.env` by itself and fills in every variable that does not exist yet. An empty value exists, so
 * naming them here is what keeps the real keys out.
 */
export const KEPT_EMPTY = [
  'AGORA_APP_CERTIFICATE',
  'AGORA_APP_ID',
  'BACKUP_ENCRYPTION_KEY',
  'CMS_BASE_URL',
  'FIREBASE_SERVICE_ACCOUNT',
  'GEMINI_API_KEY',
  'MOVIE_SYNC_CRON',
  'SENTRY_AUTH_TOKEN',
  'SENTRY_DSN',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID',
  'TMDB_API_KEY',
];
for (const key of KEPT_EMPTY) process.env[key] = '';
Object.assign(process.env, values);

/** Second safety net: a test that tries to leave this machine fails instead of calling the real thing. */
const LOCAL = /^(127\.0\.0\.1|::1|localhost|::ffff:127\.0\.0\.1)$/;
type Connect = (this: Socket, ...args: unknown[]) => Socket;
const connect = Socket.prototype.connect as Connect;
Socket.prototype.connect = function (this: Socket, ...args: unknown[]) {
  const first = (Array.isArray(args[0]) ? args[0][0] : args[0]) as { host?: string; path?: string } | undefined;
  const host = typeof first === 'object' ? first?.host : undefined;
  if (host && !LOCAL.test(host)) {
    const error = new Error(`Tests may not connect to ${host}`);
    process.nextTick(() => this.destroy(error));
    return this;
  }
  return connect.apply(this, args);
};
