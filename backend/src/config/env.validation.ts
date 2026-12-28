/** Without these the server would start and then fail, or be open to forged tokens. */
const REQUIRED = [
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'SERVER_API_KEY',
  'CORS_ORIGINS',
  'WATERMARK_SECRET',
  'B2_ENDPOINT',
  'B2_BUCKET',
  'B2_ACCESS_KEY_ID',
  'B2_SECRET_ACCESS_KEY',
  'B2_PUBLIC_URL',
];
const MIN_SECRET_LENGTH = 32;

/**
 * Stops a production server that is missing a setting, naming all of them at once and never printing a value.
 * Registered as a config loader, so it runs after `.env` was read.
 */
export function validateEnv(env: Record<string, string | undefined> = process.env): object {
  if (env.NODE_ENV !== 'production') return {};
  const text = (key: string) => env[key]?.trim() ?? '';
  const problems = REQUIRED.filter((key) => !text(key) && !(key === 'CORS_ORIGINS' && text('FRONTEND_URL'))).map(
    (key) => `${key} is not set`,
  );
  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'WATERMARK_SECRET']) {
    if (text(key) && text(key).length < MIN_SECRET_LENGTH)
      problems.push(`${key} is shorter than ${MIN_SECRET_LENGTH} characters`);
  }
  if (text('JWT_SECRET') && text('JWT_SECRET') === text('JWT_REFRESH_SECRET')) {
    problems.push('JWT_SECRET and JWT_REFRESH_SECRET must differ');
  }
  if (problems.length) throw new Error(`Invalid settings:\n- ${problems.join('\n- ')}`);
  return {};
}
