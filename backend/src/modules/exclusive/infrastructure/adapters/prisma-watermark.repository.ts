import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { WatermarkOwner, WatermarkRepositoryPort } from '../../domain';

@Injectable()
export class PrismaWatermarkRepository implements WatermarkRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findCode(id: string): Promise<string | null> {
    const select = { watermarkCode: true };
    return (await this.prisma.user.findUniqueOrThrow({ where: { id }, select })).watermarkCode;
  }

  async assign(id: string, watermarkCode: string): Promise<boolean> {
    try {
      await this.prisma.user.update({ where: { id }, data: { watermarkCode }, select: { id: true } });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') return false;
      throw error;
    }
  }

  findOwner(watermarkCode: string): Promise<WatermarkOwner | null> {
    return this.prisma.user.findUnique({
      where: { watermarkCode },
      select: { id: true, email: true, name: true, tier: true },
    });
  }
}
