import { Inject, Injectable, Logger } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';

/** The `sessionId` claim of a refresh token we issued and stored ourselves, so the signature is not checked again. */
export function sessionIdOf(refreshToken: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(refreshToken.split('.')[1], 'base64url').toString('utf8'));
    return typeof payload?.sessionId === 'string' ? payload.sessionId : null;
  } catch {
    return null;
  }
}

/**
 * Ends a user's sessions on every device: the refresh tokens in the database and the `session:<id>` keys in Redis that
 * keep access tokens valid. Doing only one of the two leaves the other usable.
 */
@Injectable()
export class SessionRevocationService {
  private readonly logger = new Logger(SessionRevocationService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  /**
   * [keepSessionId] is the device that asked, which stays signed in. Rows are deleted, not marked revoked: a revoked
   * token presented later counts as theft and would end the kept session too.
   */
  async revokeAll(userId: string, keepSessionId?: string): Promise<void> {
    const tokens = await this.prisma.refreshToken.findMany({
      where: { userId },
      select: { id: true, token: true },
    });
    const ended = tokens
      .map(({ id, token }) => ({ id, sessionId: sessionIdOf(token) }))
      .filter(({ sessionId }) => !keepSessionId || sessionId !== keepSessionId);
    if (!ended.length) return;

    await this.prisma.refreshToken.deleteMany({ where: { id: { in: ended.map((t) => t.id) } } });

    const keys = ended.flatMap(({ sessionId }) => (sessionId ? [`session:${sessionId}`] : []));
    if (keys.length) await this.redis.del(...keys);
    this.logger.log(`Ended ${ended.length} session(s) of user ${userId}`);
  }
}
