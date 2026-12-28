import { validateEnv } from './env.validation';

const complete = {
  NODE_ENV: 'production',
  DATABASE_URL: 'x',
  UPSTASH_REDIS_REST_URL: 'x',
  UPSTASH_REDIS_REST_TOKEN: 'x',
  SERVER_API_KEY: 'x',
  CORS_ORIGINS: 'x',
  B2_ENDPOINT: 'x',
  B2_BUCKET: 'x',
  B2_ACCESS_KEY_ID: 'x',
  B2_SECRET_ACCESS_KEY: 'x',
  B2_PUBLIC_URL: 'x',
  JWT_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  WATERMARK_SECRET: 'c'.repeat(32),
};

describe('validateEnv', () => {
  it('accepts a complete production environment and anything in development', () => {
    expect(() => validateEnv(complete)).not.toThrow();
    expect(() => validateEnv({ NODE_ENV: 'development' })).not.toThrow();
  });

  it('names everything that is missing', () => {
    expect(() => validateEnv({ ...complete, DATABASE_URL: '', B2_BUCKET: undefined })).toThrow(
      /DATABASE_URL is not set\n- B2_BUCKET is not set/,
    );
  });

  it('refuses weak or repeated secrets without printing them', () => {
    expect(() => validateEnv({ ...complete, JWT_SECRET: 'ngan-qua' })).toThrow(/JWT_SECRET is shorter/);
    expect(() => validateEnv({ ...complete, JWT_SECRET: 'ngan-qua' })).not.toThrow(/ngan-qua/);
    expect(() => validateEnv({ ...complete, JWT_REFRESH_SECRET: complete.JWT_SECRET })).toThrow(/must differ/);
  });
});
