import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { STREAM_TICKET, TokenServicePort, TokenPayload } from '../../domain';
import { resolveJwtSecret } from '@/shared/infrastructure/auth/jwt-secrets';

@Injectable()
export class JwtTokenService implements TokenServicePort {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  generateAccessToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload);
  }

  generateRefreshToken(payload: TokenPayload, days: number): string {
    const refreshSecret =
      resolveJwtSecret(this.configService, 'JWT_REFRESH_SECRET');
    return this.jwtService.sign(payload, {
      secret: refreshSecret,
      expiresIn: `${days}d`,
    });
  }

  generateStreamTicket(payload: TokenPayload): string {
    const { userId, email, sessionId } = payload;
    return this.jwtService.sign({ userId, email, sessionId, purpose: STREAM_TICKET }, { expiresIn: '60s' });
  }

  verifyAccessToken(token: string): TokenPayload | null {
    try {
      const payload = this.jwtService.verify<TokenPayload>(token);
      return payload.purpose ? null : payload;
    } catch {
      return null;
    }
  }

  verifyRefreshToken(token: string): TokenPayload | null {
    try {
      const refreshSecret = resolveJwtSecret(this.configService, 'JWT_REFRESH_SECRET');
      return this.jwtService.verify<TokenPayload>(token, {
        secret: refreshSecret,
      });
    } catch {
      return null;
    }
  }

  /** @deprecated use verifyAccessToken */
  verifyToken(token: string): TokenPayload | null {
    return this.verifyAccessToken(token);
  }
}
