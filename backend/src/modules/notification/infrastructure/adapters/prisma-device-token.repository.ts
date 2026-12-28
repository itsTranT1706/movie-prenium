import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { DeviceTokenRepositoryPort } from '../../domain';

@Injectable()
export class PrismaDeviceTokenRepository implements DeviceTokenRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async save(userId: string, token: string, platform: string): Promise<void> {
    const data = { userId, platform };
    await this.prisma.deviceToken.upsert({ where: { token }, create: { token, ...data }, update: data });
  }

  async delete(userId: string, token: string): Promise<void> {
    await this.prisma.deviceToken.deleteMany({ where: { userId, token } });
  }

  async deleteMany(tokens: string[]): Promise<void> {
    await this.prisma.deviceToken.deleteMany({ where: { token: { in: tokens } } });
  }

  findByUsers(userIds: string[]): Promise<{ userId: string; token: string }[]> {
    return this.prisma.deviceToken.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, token: true },
    });
  }
}
