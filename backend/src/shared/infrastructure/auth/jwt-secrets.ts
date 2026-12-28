import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const logger = new Logger('JwtSecrets');

/** Named wherever a token is checked: the token itself must not choose how it is verified. */
export const JWT_ALGORITHM = 'HS256';

/**
 * Returns a signing secret from config. In production a missing secret is a startup error: falling back to a
 * well-known default would let anyone forge tokens. Outside production the fallback is kept for local dev.
 */
export function resolveJwtSecret(
  config: Pick<ConfigService, 'get'>,
  key: 'JWT_SECRET' | 'JWT_REFRESH_SECRET',
  isProduction = process.env.NODE_ENV === 'production',
): string {
  const value = config.get<string>(key);
  if (value) return value;
  if (isProduction) throw new Error(`${key} must be set in production`);
  logger.warn(`${key} is not set; using an insecure development default`);
  return key === 'JWT_SECRET' ? 'default-secret' : 'default-refresh-secret';
}
