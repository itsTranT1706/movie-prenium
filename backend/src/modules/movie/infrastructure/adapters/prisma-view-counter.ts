import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { ViewCounterPort, ViewIncrement } from '../../domain/ports/view-counter.port';

@Injectable()
export class PrismaViewCounter implements ViewCounterPort {
  constructor(private readonly prisma: PrismaService) {}

  async addViews(entries: ViewIncrement[]): Promise<void> {
    if (entries.length === 0) return;
    await this.prisma.$transaction(async (tx) => {
      for (const { movieId, count } of entries) {
        await tx.movie.updateMany({
          where: { id: movieId },
          data: { viewCount: { increment: count } },
        });
      }
    });
  }
}
