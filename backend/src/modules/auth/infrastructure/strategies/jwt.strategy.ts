import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { JWT_ALGORITHM, resolveJwtSecret } from '@/shared/infrastructure/auth/jwt-secrets';
import { SESSIONS, SessionsPort } from '@/shared/ports';
import { STREAM_TICKET, TokenPayload } from '../../domain';

const isStreamRequest = (req: Request): boolean => req?.path?.endsWith('/sync/live') === true;

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        // EventSource cannot send headers, so the notification stream alone may carry a ticket in its URL.
        (req: Request) => (isStreamRequest(req) && typeof req.query?.ticket === 'string' ? req.query.ticket : null),
      ]),
      ignoreExpiration: false,
      passReqToCallback: true,
      secretOrKey: resolveJwtSecret(config, 'JWT_SECRET'),
      algorithms: [JWT_ALGORITHM],
    });
  }

  /** Role and tier come from the session, not from the token: a token cannot outlive a change of either. */
  async validate(req: Request, payload: TokenPayload): Promise<AuthenticatedUser> {
    // A ticket opens the stream only; an access token (no purpose) opens everything else.
    if (payload.purpose && !(payload.purpose === STREAM_TICKET && isStreamRequest(req))) {
      throw new UnauthorizedException('Token not valid here');
    }
    const user = payload.sessionId ? await this.sessions.find(payload.sessionId, { extend: true }) : null;
    if (!user) throw new UnauthorizedException('Session expired or invalid');
    return user;
  }
}
