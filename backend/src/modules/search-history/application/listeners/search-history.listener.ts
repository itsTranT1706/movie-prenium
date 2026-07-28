import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

@Injectable()
export class SearchHistoryListener {
  private readonly logger = new Logger(SearchHistoryListener.name);

  constructor(private readonly prisma: PrismaService) {}

  @OnEvent('search.performed', { async: true })
  async handleSearchPerformedEvent(payload: { userId: string; query: string; mode?: 'normal' | 'smart' }) {
    const { userId, query, mode = 'normal' } = payload;
    const normalized = query.toLowerCase();

    try {
      // 1. Lưu vào lịch sử cá nhân (Upsert để cập nhật thời gian nếu đã tồn tại)
      await this.prisma.searchHistory.upsert({
        where: {
          userId_query: {
            userId,
            query,
          },
        },
        update: {
          updatedAt: new Date(),
        },
        create: {
          userId,
          query,
        },
      });

      // 2. Cộng điểm cho từ khóa phổ biến (Chỉ khi mode là normal)
      if (mode === 'normal') {
        await this.prisma.popularSearchKeyword.upsert({
          where: {
            keyword: query,
          },
          update: {
            searchCount: { increment: 1 },
            lastSearched: new Date(),
          },
          create: {
            keyword: query,
            normalized,
            searchCount: 1,
          },
        });
      }

      this.logger.debug(`Background saved search history for user ${userId}: ${query}`);
    } catch (error) {
      // Lỗi ngầm được catch và log, không làm sập server
      this.logger.error(`Failed to save search history: ${error.message}`, error.stack);
    }
  }
}
