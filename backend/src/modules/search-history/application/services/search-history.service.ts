import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

@Injectable()
export class SearchHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async getSuggestions(keyword: string) {
    if (!keyword || !keyword.trim()) {
      // Trả về top 10 trending
      const topKeywords = await this.prisma.popularSearchKeyword.findMany({
        take: 10,
        orderBy: { searchCount: 'desc' },
      });
      return topKeywords.map((k) => k.keyword);
    }

    const normalized = keyword.trim().toLowerCase();
    
    // Tìm kiếm các từ khóa hot có chứa/bắt đầu bằng ký tự gõ
    const suggestions = await this.prisma.popularSearchKeyword.findMany({
      where: {
        normalized: {
          contains: normalized,
        },
      },
      take: 10,
      orderBy: { searchCount: 'desc' },
    });

    return suggestions.map((s) => s.keyword);
  }

  async getPersonalHistory(userId: string) {
    return this.prisma.searchHistory.findMany({
      where: { userId },
      take: 10,
      orderBy: { updatedAt: 'desc' },
    });
  }

  async clearAllHistory(userId: string) {
    await this.prisma.searchHistory.deleteMany({
      where: { userId },
    });
  }

  async deleteHistoryItem(userId: string, id: string) {
    await this.prisma.searchHistory.deleteMany({
      where: { id, userId },
    });
  }
}
