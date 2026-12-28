import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { RefreshTokenRepositoryPort, StoredRefreshToken } from '../../domain';

@Injectable()
export class PrismaRefreshTokenRepository implements RefreshTokenRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async find(token: string): Promise<StoredRefreshToken | null> {
    const row = await this.prisma.refreshToken.findUnique({
      where: { token },
      select: {
        id: true,
        isRevoked: true,
        expiresAt: true,
        updatedAt: true,
        user: { select: { id: true, email: true, role: true, tier: true } },
      },
    });
    if (!row) return null;
    const { user, ...stored } = row;
    return { ...stored, user: { userId: user.id, email: user.email, role: user.role, tier: user.tier } };
  }

  async add(token: string, userId: string, expiresAt: Date, forgetRevokedBefore: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.refreshToken.deleteMany({
        where: {
          userId,
          OR: [{ expiresAt: { lt: new Date() } }, { isRevoked: true, updatedAt: { lt: forgetRevokedBefore } }],
        },
      }),
      this.prisma.refreshToken.create({ data: { token, userId, expiresAt } }),
    ]);
  }

  async revoke(token: string): Promise<boolean> {
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { token, isRevoked: false },
      data: { isRevoked: true },
    });
    return count > 0;
  }
}
