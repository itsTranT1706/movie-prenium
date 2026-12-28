import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JWT_ALGORITHM, resolveJwtSecret } from '@/shared/infrastructure/auth/jwt-secrets';
import { STREAM_TICKET, TokenPayload, TokenServicePort } from '../../domain';

@Injectable()
export class JwtTokenService implements TokenServicePort {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  generateAccessToken(payload: TokenPayload): string {
    return this.jwt.sign(payload);
  }

  generateRefreshToken(payload: TokenPayload, days: number): string {
    return this.jwt.sign(payload, { secret: this.refreshSecret, expiresIn: `${days}d` });
  }

  generateStreamTicket({ userId, email, sessionId }: TokenPayload): string {
    return this.jwt.sign({ userId, email, sessionId, purpose: STREAM_TICKET }, { expiresIn: '60s' });
  }

  verifyAccessToken(token: string): TokenPayload | null {
    const payload = this.verify(token);
    return payload?.purpose ? null : payload;
  }

  verifyRefreshToken(token: string): TokenPayload | null {
    return this.verify(token, this.refreshSecret);
  }

  private get refreshSecret(): string {
    return resolveJwtSecret(this.config, 'JWT_REFRESH_SECRET');
  }

  private verify(token: string, secret?: string): TokenPayload | null {
    try {
      return this.jwt.verify<TokenPayload>(token, { algorithms: [JWT_ALGORITHM], ...(secret && { secret }) });
    } catch {
      return null;
    }
  }
}
