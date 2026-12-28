import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  GetSkipIntroUseCase,
  SkipIntroQuery,
  SubmitSkipIntroDto,
  SubmitSkipIntroUseCase,
  VoteSkipIntroDto,
  VoteSkipIntroUseCase,
} from '../../application';

@UseGuards(TierGuard)
@Controller()
export class SkipIntroController {
  constructor(
    private readonly getSkipIntro: GetSkipIntroUseCase,
    private readonly submit: SubmitSkipIntroUseCase,
    private readonly voteFor: VoteSkipIntroUseCase,
  ) {}

  @Get('movies/:movieId/skip-intro')
  async get(@Param('movieId') movieId: string, @Query() { episode }: SkipIntroQuery) {
    const entry = await this.getSkipIntro.execute(movieId, episode);
    return {
      success: true,
      data: entry && { id: entry.id, introStart: entry.introStart, introEnd: entry.introEnd },
    };
  }

  @Post('skip-intro')
  @UserRateLimit('skip-intro', { limit: 20, windowSec: 600 })
  async create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: SubmitSkipIntroDto) {
    const result = await this.submit.execute(userId, dto);
    if (result.isFailure) return { success: false, error: result.error.message };
    const message = 'Cảm ơn bạn đã đóng góp! Đang chờ admin duyệt.';
    return { success: true, data: { id: result.value.id }, message };
  }

  @Post('skip-intro/:id/vote')
  async vote(
    @CurrentUser() { userId }: AuthenticatedUser,
    @Param('id') id: string,
    @Body() { voteType }: VoteSkipIntroDto,
  ) {
    const result = await this.voteFor.execute(id, userId, voteType);
    return result.isFailure ? { success: false, error: result.error.message } : { success: true, data: result.value };
  }
}
