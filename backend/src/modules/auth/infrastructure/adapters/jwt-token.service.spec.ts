import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from './jwt-token.service';

const SECRET = 'access-secret-of-at-least-32-characters';
const REFRESH_SECRET = 'refresh-secret-of-at-least-32-characters';
const PAYLOAD = { userId: 'an', email: 'an@example.test', sessionId: 's1' };

describe('JwtTokenService', () => {
  const jwt = new JwtService({ secret: SECRET, signOptions: { expiresIn: '1h' } });
  const tokens = new JwtTokenService(
    jwt,
    new ConfigService({ JWT_SECRET: SECRET, JWT_REFRESH_SECRET: REFRESH_SECRET }),
  );

  it('accepts its own tokens, each for its own purpose only', () => {
    const access = tokens.generateAccessToken(PAYLOAD);
    const refresh = tokens.generateRefreshToken(PAYLOAD, 7);
    expect(tokens.verifyAccessToken(access)).toMatchObject(PAYLOAD);
    expect(tokens.verifyRefreshToken(refresh)).toMatchObject(PAYLOAD);
    expect(tokens.verifyAccessToken(refresh)).toBeNull();
    expect(tokens.verifyRefreshToken(access)).toBeNull();
    expect(tokens.verifyAccessToken(tokens.generateStreamTicket(PAYLOAD))).toBeNull();
  });

  it('refuses any algorithm but the one it signs with', () => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    expect(tokens.verifyAccessToken(jwt.sign(PAYLOAD, { algorithm: 'HS512' }))).toBeNull();
    expect(tokens.verifyAccessToken(`${part({ alg: 'none', typ: 'JWT' })}.${part(PAYLOAD)}.`)).toBeNull();
  });
});
