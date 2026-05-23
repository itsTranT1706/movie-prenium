import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { TOKEN_SERVICE, TokenServicePort } from '../../domain';

export interface LogoutResult {
  success: boolean;
}

@Injectable()
export class LogoutUseCase {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
  ) {}

  async execute(refreshToken: string): Promise<void> {
    if (!refreshToken) return;

    try {
      const payload = this.tokenService.verifyRefreshToken(refreshToken);
      if (payload && payload.sessionId) {
        await this.redis.del(`session:${payload.sessionId}`);
      }
    } catch (e) {
      console.error('Failed to revoke Redis session on logout:', e);
    }

    try {
      await this.prisma.refreshToken.update({
        where: { token: refreshToken },
        data: { isRevoked: true },
      });
    } catch {
      // Token not found — already logged out or never existed
    }
  }
}
