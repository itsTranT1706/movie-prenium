import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { PlaybackRecord, PlaybackRecordRepositoryPort, RecordedPlayback } from '../../domain';

@Injectable()
export class PrismaPlaybackRecordRepository implements PlaybackRecordRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async add(data: PlaybackRecord): Promise<void> {
    await this.prisma.exclusivePlayback.create({ data });
  }

  async findByUser(userId: string, take: number): Promise<RecordedPlayback[]> {
    const rows = await this.prisma.exclusivePlayback.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
      select: { sourceId: true, kind: true, ip: true, createdAt: true, movie: { select: { title: true, slug: true } } },
    });
    return rows.map(({ movie, ...record }) => ({ movieTitle: movie.title, movieSlug: movie.slug, ...record }));
  }

  async deleteOlderThan(before: Date): Promise<void> {
    await this.prisma.exclusivePlayback.deleteMany({ where: { createdAt: { lt: before } } });
  }
}
