import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { SESSION_TTL_SECONDS, TokenPayload } from '../../domain';
import { resolveJwtSecret } from '@/shared/infrastructure/auth/jwt-secrets';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (req) => {
          return (req?.query?.token as string) || null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: resolveJwtSecret(configService, 'JWT_SECRET'),
    });
  }

  async validate(payload: TokenPayload): Promise<any> {
    if (!payload.sessionId) {
      throw new UnauthorizedException('Session key missing in token payload');
    }

    const sessionData = await this.redis.get(`session:${payload.sessionId}`);
    if (!sessionData) {
      throw new UnauthorizedException('Session expired or invalid');
    }

    let userSession: any;
    if (typeof sessionData === 'string') {
      try {
        userSession = JSON.parse(sessionData);
      } catch {
        throw new UnauthorizedException('Invalid session data format');
      }
    } else {
      userSession = sessionData;
    }

    // Auto-extend session TTL to keep active user sessions alive
    await this.redis.expire(`session:${payload.sessionId}`, SESSION_TTL_SECONDS);

    return {
      userId: userSession.userId,
      email: userSession.email,
      role: userSession.role,
      tier: userSession.tier,
      sessionId: payload.sessionId,
    };
  }
}
