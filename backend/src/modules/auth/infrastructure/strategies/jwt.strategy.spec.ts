import { JwtService } from '@nestjs/jwt';
import { JwtStrategy } from './jwt.strategy';
import { JwtTokenService } from '../adapters/jwt-token.service';

const config: any = { get: (k: string) => (k === 'JWT_SECRET' ? 'access-secret' : 'refresh-secret') };
const jwt = new JwtService({ secret: 'access-secret', signOptions: { expiresIn: '1h' } });
const tokens = new JwtTokenService(jwt, config);
const user = { userId: 'u1', email: 'a@b.c', sessionId: 's1' };

/** Runs the real passport strategy against a request, as the guard does. */
function authenticate(path: string, o: { query?: object; bearer?: string }): Promise<'ok' | 'denied'> {
  const sessions = { find: () => Promise.resolve({ ...user, role: 'USER', tier: 'PRO' }) };
  const strategy: any = new JwtStrategy(config, sessions as never);
  return new Promise((resolve) => {
    strategy.success = () => resolve('ok');
    strategy.fail = () => resolve('denied');
    strategy.error = () => resolve('denied');
    strategy.authenticate({
      path,
      query: o.query ?? {},
      headers: o.bearer ? { authorization: `Bearer ${o.bearer}` } : {},
    });
  });
}

describe('JwtStrategy', () => {
  const access = tokens.generateAccessToken(user);
  const ticket = tokens.generateStreamTicket(user);
  const LIVE = '/api/v1/sync/live';

  it('accepts an access token in the header, on the stream too (mobile app)', async () => {
    expect(await authenticate('/api/v1/auth/me', { bearer: access })).toBe('ok');
    expect(await authenticate(LIVE, { bearer: access })).toBe('ok');
  });

  it('no longer reads an access token from the URL', async () => {
    expect(await authenticate('/api/v1/auth/me', { query: { token: access } })).toBe('denied');
    expect(await authenticate(LIVE, { query: { token: access } })).toBe('denied');
  });

  it('accepts a ticket on the stream only', async () => {
    expect(await authenticate(LIVE, { query: { ticket } })).toBe('ok');
    expect(await authenticate('/api/v1/auth/me', { query: { ticket } })).toBe('denied');
    expect(await authenticate('/api/v1/auth/me', { bearer: ticket })).toBe('denied');
  });

  it('does not let a ticket open a watch-together socket', () => {
    expect(tokens.verifyAccessToken(ticket)).toBeNull();
    expect(tokens.verifyAccessToken(access)?.userId).toBe('u1');
  });
});
