import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Result } from '@/shared/domain';
import { SESSION_TTL_SECONDS, TOKEN_SERVICE, TokenServicePort } from '../../domain';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';
import { SessionRevocationService } from '@/shared/infrastructure/auth/session-revocation.service';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

export interface RefreshTokenResult {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class RefreshTokenUseCase {
  constructor(
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly settings: AppSettingsService,
    private readonly sessions: SessionRevocationService,
  ) {}

  async execute(
    incomingRefreshToken: string,
  ): Promise<Result<RefreshTokenResult>> {
    // Verify JWT signature first
    const payload = this.tokenService.verifyRefreshToken(incomingRefreshToken);
    if (!payload) {
      return Result.fail(new Error('Invalid refresh token'));
    }

    // Check DB: token must exist and not be revoked
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: incomingRefreshToken },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      return Result.fail(new Error('Refresh token revoked or expired'));
    }

    if (storedToken.isRevoked) {
      // 30-second Grace Period for concurrent tab refreshes
      const now = new Date();
      const sixtySecondsAgo = new Date(now.getTime() - 60 * 1000);

      if (storedToken.updatedAt > sixtySecondsAgo) {
        // Token was revoked very recently. This is a concurrent refresh from another tab.
        // We deny the request but DO NOT log the user out everywhere.
        // The frontend API client's retry logic/deduplication will naturally handle this.
        return Result.fail(new Error('Concurrent refresh request rejected'));
      }

      console.warn(
        `❌ [RefreshTokenUseCase] Malicious reuse detected for user ${payload.userId}. Token revoked at ${storedToken.updatedAt.toISOString()}, current time ${now.toISOString()}. Diff: ${now.getTime() - storedToken.updatedAt.getTime()}ms`,
      );

      // Possible malicious token reuse: end every session of this user, access tokens included.
      await this.sessions.revokeAll(payload.userId);

      return Result.fail(new Error('Refresh token reused maliciously'));
    }

    // Fetch latest user info from Database to sync role/tier
    const user = await this.prisma.user.findUnique({
      where: { id: payload.userId },
    });
    if (!user) {
      return Result.fail(new Error('User not found'));
    }

    // Revoke old Redis session
    if (payload.sessionId) {
      await this.redis.del(`session:${payload.sessionId}`);
    }

    // Generate new Redis session
    const newSessionId = uuidv4();
    await this.redis.set(
      `session:${newSessionId}`,
      JSON.stringify({
        userId: user.id,
        email: user.email,
        role: user.role,
        tier: user.tier,
      }),
      { ex: SESSION_TTL_SECONDS },
    );

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      sessionId: newSessionId,
      rememberMe: !!payload.rememberMe,
    };

    // Token rotation: revoke old, issue new
    const { sessionDays } = await this.settings.get();
    const accessToken = this.tokenService.generateAccessToken(tokenPayload);
    const newRefreshToken =
      this.tokenService.generateRefreshToken(tokenPayload, sessionDays);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + sessionDays);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    await this.prisma.$transaction([
      // 1. Clean up old tokens to prevent DB bloat
      this.prisma.refreshToken.deleteMany({
        where: {
          userId: payload.userId,
          OR: [
            { expiresAt: { lt: new Date() } },
            { isRevoked: true, updatedAt: { lt: sevenDaysAgo } },
          ],
        },
      }),
      // 2. Revoke the token just used
      this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { isRevoked: true },
      }),
      // 3. Issue the new token
      this.prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: payload.userId,
          expiresAt,
        },
      }),
    ]);

    return Result.ok({ accessToken, refreshToken: newRefreshToken });
  }
}
