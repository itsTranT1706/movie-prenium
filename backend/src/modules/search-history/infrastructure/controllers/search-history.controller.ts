import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  ClearSearchHistoryUseCase,
  GetSearchHistoryUseCase,
  GetSearchSuggestionsUseCase,
  SaveSearchHistoryDto,
  SaveSearchUseCase,
  SuggestionsQuery,
} from '../../application';

@Controller('search-history')
export class SearchHistoryController {
  constructor(
    private readonly getSuggestions: GetSearchSuggestionsUseCase,
    private readonly getHistory: GetSearchHistoryUseCase,
    private readonly saveSearch: SaveSearchUseCase,
    private readonly clearHistory: ClearSearchHistoryUseCase,
  ) {}

  @Get('suggestions')
  suggestions(@Query() { q }: SuggestionsQuery) {
    return this.getSuggestions.execute(q);
  }

  @Get()
  list(@CurrentUser() { userId }: AuthenticatedUser) {
    return this.getHistory.execute(userId);
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UserRateLimit('save-search', { limit: 30, windowSec: 60 })
  async save(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: SaveSearchHistoryDto) {
    await this.saveSearch.execute(userId, dto);
    return { success: true, message: 'Search event triggered' };
  }

  @Delete()
  async clear(@CurrentUser() { userId }: AuthenticatedUser) {
    await this.clearHistory.execute(userId);
    return { success: true };
  }

  @Delete(':id')
  async remove(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string) {
    await this.clearHistory.execute(userId, id);
    return { success: true };
  }
}
