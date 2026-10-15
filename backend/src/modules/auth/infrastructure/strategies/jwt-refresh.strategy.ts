import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { TokenPayload } from '../../domain';
import { resolveJwtSecret } from '@/shared/infrastructure/auth/jwt-secrets';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          console.log('🛡️ [JwtRefreshStrategy] Extractor triggered');
          console.log('🛡️ [JwtRefreshStrategy] req.cookies:', req?.cookies);
          const token = req?.cookies?.refreshToken ?? null;
          console.log(
            '🛡️ [JwtRefreshStrategy] Extracted token length:',
            token?.length || 0,
          );
          return token;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey:
        resolveJwtSecret(configService, 'JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    payload: TokenPayload,
  ): Promise<TokenPayload & { refreshToken: string }> {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }
    return { ...payload, refreshToken };
  }
}
