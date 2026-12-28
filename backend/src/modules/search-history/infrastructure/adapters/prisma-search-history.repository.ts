import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { foldText } from '@/shared/utils/fold-text';
import { SearchEntry, SearchHistoryRepositoryPort } from '../../domain';

@Injectable()
export class PrismaSearchHistoryRepository implements SearchHistoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findByUser(userId: string, take: number): Promise<SearchEntry[]> {
    return this.prisma.searchHistory.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' }, take });
  }

  async remember(userId: string, query: string): Promise<Date | null> {
    const where = { userId_query: { userId, query } };
    const before = await this.prisma.searchHistory.findUnique({ where, select: { updatedAt: true } });
    await this.prisma.searchHistory.upsert({ where, update: { updatedAt: new Date() }, create: { userId, query } });
    return before?.updatedAt ?? null;
  }

  async delete(userId: string, id?: string): Promise<void> {
    await this.prisma.searchHistory.deleteMany({ where: { userId, id } });
  }

  async findPopular(part: string, take: number): Promise<string[]> {
    const rows = await this.prisma.popularSearchKeyword.findMany({
      where: part
        ? {
            // Older rows keep their accents in `normalized`.
            OR: [{ normalized: { contains: foldText(part) } }, { keyword: { contains: part, mode: 'insensitive' } }],
          }
        : {},
      orderBy: { searchCount: 'desc' },
      take,
      select: { keyword: true },
    });
    return rows.map((row) => row.keyword);
  }

  async countSearch(keyword: string): Promise<void> {
    await this.prisma.popularSearchKeyword.upsert({
      where: { keyword },
      update: { searchCount: { increment: 1 }, lastSearched: new Date() },
      create: { keyword, normalized: foldText(keyword) },
    });
  }
}
