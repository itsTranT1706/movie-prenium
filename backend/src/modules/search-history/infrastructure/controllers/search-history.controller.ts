import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtAuthGuard } from '@/modules/auth/infrastructure/guards/jwt-auth.guard';
import { SearchHistoryService } from '../../application/services/search-history.service';
import { SaveSearchHistoryDto } from '../../application/dtos/save-search-history.dto';
import { Request } from 'express';

@Controller('search-history')
export class SearchHistoryController {
  constructor(
    private readonly searchHistoryService: SearchHistoryService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Get('suggestions')
  async getSuggestions(@Query('q') keyword: string) {
    return this.searchHistoryService.getSuggestions(keyword);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getPersonalHistory(@Req() req: Request & { user: any }) {
    return this.searchHistoryService.getPersonalHistory(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async saveSearchHistory(@Req() req: Request & { user: any }, @Body() dto: SaveSearchHistoryDto) {
    if (dto.query && dto.query.trim()) {
      // Bắn event để xử lý bất đồng bộ, không block API response
      this.eventEmitter.emit('search.performed', {
        userId: req.user.userId,
        query: dto.query.trim(),
        mode: dto.mode || 'normal',
      });
    }
    return { success: true, message: 'Search event triggered' };
  }

  @UseGuards(JwtAuthGuard)
  @Delete()
  async clearAllHistory(@Req() req: Request & { user: any }) {
    await this.searchHistoryService.clearAllHistory(req.user.userId);
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async deleteHistoryItem(@Req() req: Request & { user: any }, @Param('id') id: string) {
    await this.searchHistoryService.deleteHistoryItem(req.user.userId, id);
    return { success: true };
  }
}
