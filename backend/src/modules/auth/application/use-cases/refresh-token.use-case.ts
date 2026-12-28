import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SESSIONS, SessionsPort } from '@/shared/ports';
import { REFRESH_TOKEN_REPOSITORY, RefreshTokenRepositoryPort, TOKEN_SERVICE, TokenServicePort } from '../../domain';
import { SignIn, SignInService } from '../services/sign-in.service';

/** Two tabs may refresh with the same token at once. Within this time that is not treated as theft. */
const CONCURRENT_MS = 60_000;

/** The cookie must be left alone: another tab has just replaced it with a good one. */
export class ConcurrentRefreshError extends Error {
  constructor() {
    super('Concurrent refresh request rejected');
  }
}

/** Swaps a refresh token for a new pair. Each token works once; a used one that comes back ends every session. */
@Injectable()
export class RefreshTokenUseCase {
  private readonly logger = new Logger(RefreshTokenUseCase.name);

  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenServicePort,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepositoryPort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
    private readonly signIn: SignInService,
  ) {}

  async execute(token: string): Promise<Result<SignIn & { rememberMe: boolean }>> {
    const payload = this.tokens.verifyRefreshToken(token);
    if (!payload) throw new UnauthorizedException('Invalid refresh token');

    const stored = await this.refreshTokens.find(token);
    if (!stored || stored.expiresAt < new Date()) return Result.fail(new Error('Refresh token revoked or expired'));
    const { userId } = stored.user;

    if (stored.isRevoked && Date.now() - stored.updatedAt.getTime() >= CONCURRENT_MS) {
      this.logger.warn(`Refresh token reuse for user ${userId}: ending every session`);
      await this.sessions.endAll(userId);
      return Result.fail(new Error('Refresh token reused maliciously'));
    }
    if (!(await this.refreshTokens.revoke(token))) return Result.fail(new ConcurrentRefreshError());

    const rememberMe = !!payload.rememberMe;
    const fresh = await this.signIn.open(stored.user, rememberMe);
    await this.sessions.replace(userId, payload.sessionId, fresh.sessionId);
    return Result.ok({ ...fresh, rememberMe });
  }
}
