import { Module } from '@nestjs/common';
import { SearchHistoryController } from './infrastructure/controllers/search-history.controller';
import { SearchHistoryService } from './application/services/search-history.service';
import { SearchHistoryListener } from './application/listeners/search-history.listener';
// We don't necessarily need SharedModule if we only use PrismaService which is global, or if PrismaModule is global.
// Wait, PrismaModule is imported globally in AppModule, but we can import it directly.
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [SearchHistoryController],
  providers: [SearchHistoryService, SearchHistoryListener],
  exports: [SearchHistoryService],
})
export class SearchHistoryModule {}
