import { Inject, Injectable } from '@nestjs/common';
import { SESSIONS, SessionsPort } from '@/shared/ports';
import { REFRESH_TOKEN_REPOSITORY, RefreshTokenRepositoryPort, TOKEN_SERVICE, TokenServicePort } from '../../domain';

@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepositoryPort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenServicePort,
  ) {}

  /** Ends the session of the access token and the one behind the refresh cookie; usually they are the same. */
  async execute(userId: string, sessionId: string, refreshToken?: string): Promise<void> {
    const cookie = refreshToken ? this.tokens.verifyRefreshToken(refreshToken) : null;
    if (refreshToken && cookie) {
      await this.refreshTokens.revoke(refreshToken);
      if (cookie.sessionId !== sessionId) await this.sessions.end(cookie.userId, cookie.sessionId);
    }
    await this.sessions.end(userId, sessionId);
  }
}
