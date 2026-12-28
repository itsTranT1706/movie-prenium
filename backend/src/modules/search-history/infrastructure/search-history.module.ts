import { Module } from '@nestjs/common';
import {
  ClearSearchHistoryUseCase,
  GetSearchHistoryUseCase,
  GetSearchSuggestionsUseCase,
  SaveSearchUseCase,
} from '../application';
import { SEARCH_HISTORY_REPOSITORY } from '../domain';
import { PrismaSearchHistoryRepository } from './adapters/prisma-search-history.repository';
import { SearchHistoryController } from './controllers/search-history.controller';

@Module({
  controllers: [SearchHistoryController],
  providers: [
    GetSearchSuggestionsUseCase,
    GetSearchHistoryUseCase,
    SaveSearchUseCase,
    ClearSearchHistoryUseCase,
    { provide: SEARCH_HISTORY_REPOSITORY, useClass: PrismaSearchHistoryRepository },
  ],
})
export class SearchHistoryModule {}
