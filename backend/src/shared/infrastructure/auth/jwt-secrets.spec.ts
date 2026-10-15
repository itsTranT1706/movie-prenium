import { resolveJwtSecret } from './jwt-secrets';

const cfg = (values: Record<string, string>) => ({ get: (k: string) => values[k] }) as any;

describe('resolveJwtSecret', () => {
  it('returns the configured secret', () => {
    expect(resolveJwtSecret(cfg({ JWT_SECRET: 's3cret' }), 'JWT_SECRET', true)).toBe('s3cret');
  });

  it('throws in production when missing', () => {
    expect(() => resolveJwtSecret(cfg({}), 'JWT_SECRET', true)).toThrow('JWT_SECRET must be set in production');
    expect(() => resolveJwtSecret(cfg({}), 'JWT_REFRESH_SECRET', true)).toThrow('JWT_REFRESH_SECRET');
  });

  it('falls back to a dev default outside production', () => {
    expect(resolveJwtSecret(cfg({}), 'JWT_SECRET', false)).toBe('default-secret');
    expect(resolveJwtSecret(cfg({}), 'JWT_REFRESH_SECRET', false)).toBe('default-refresh-secret');
  });
});
