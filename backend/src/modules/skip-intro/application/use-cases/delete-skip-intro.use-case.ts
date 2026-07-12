import { Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';

@Injectable()
export class DeleteSkipIntroUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(id: string): Promise<Result<void>> {
    const existing = await this.prisma.skipIntro.findUnique({ where: { id } });
    if (!existing) {
      return Result.fail(new Error('Không tìm thấy'));
    }
    await this.prisma.skipIntro.delete({ where: { id } });
    return Result.ok(undefined);
  }
}
