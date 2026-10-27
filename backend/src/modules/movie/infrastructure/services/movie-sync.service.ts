import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { MovieSyncPort } from '../../domain';

/** Database-only slug lookup. Never writes to `movies`; only the sync cron does. */
@Injectable()
export class MovieSyncService implements MovieSyncPort {
  constructor(private readonly prisma: PrismaService) {}

  async findIdBySlug(slug: string): Promise<string | null> {
    if (!slug) return null;
    const existing = await this.prisma.movie.findFirst({
      where: { slug },
      select: { id: true },
    });
    return existing?.id ?? null;
  }
}
