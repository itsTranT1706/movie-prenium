import { Inject, Injectable } from '@nestjs/common';
import { Result, hasPremiumAccess } from '@/shared/domain';
import { REFRESH_TOKEN_REPOSITORY, RefreshTokenRepositoryPort, TOKEN_SERVICE, TokenServicePort } from '../../domain';

export interface SessionResult {
  userId: string;
  role: string;
  tier: string;
  isActivated: boolean;
}

/**
 * Who the refresh cookie belongs to, decided here and never by the browser. The web server asks this before it renders
 * anything premium. Read-only: unlike refresh it neither rotates the token nor revokes anything on a failed check.
 * One query: the stored token and its user's role/tier together.
 */
@Injectable()
export class GetSessionUseCase {
  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokenService: TokenServicePort,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepositoryPort,
  ) {}

  async execute(refreshToken: string | undefined): Promise<Result<SessionResult>> {
    if (!refreshToken) return Result.fail(new Error('No session'));

    // Signature and expiry first: a forged or stale cookie never reaches the database.
    if (!this.tokenService.verifyRefreshToken(refreshToken)) return Result.fail(new Error('Invalid session'));

    const stored = await this.refreshTokens.find(refreshToken);
    if (!stored || stored.isRevoked || stored.expiresAt < new Date()) {
      return Result.fail(new Error('Session expired'));
    }

    const { userId, role, tier } = stored.user;
    return Result.ok({ userId, role, tier, isActivated: hasPremiumAccess(stored.user) });
  }
}
