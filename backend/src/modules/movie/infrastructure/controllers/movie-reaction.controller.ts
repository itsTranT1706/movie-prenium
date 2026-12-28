import { Body, Controller, Get, Inject, Param, Post, UseGuards } from '@nestjs/common';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { REACTION_REPOSITORY, ReactionRepositoryPort, ReactionType } from '../../domain';

class ReactDto {
  @IsEnum(ReactionType) reaction: ReactionType;
  @IsInt() @Min(0) @Max(100) score: number;
  @IsOptional() @IsString() @MaxLength(2000) review?: string;
}

@UseGuards(TierGuard)
@Controller('movies/reactions')
export class MovieReactionController {
  constructor(@Inject(REACTION_REPOSITORY) private readonly reactions: ReactionRepositoryPort) {}

  @Post(':id')
  async react(@Param('id') movieId: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: ReactDto) {
    const data = await this.reactions.saveReaction(user.userId, movieId, dto.reaction, dto.score, dto.review);
    return { success: true, data };
  }

  @Get(':id/stats')
  async stats(@Param('id') movieId: string) {
    return { success: true, data: await this.reactions.getReactionStats(movieId) };
  }

  @Get(':id/my-reaction')
  async mine(@Param('id') movieId: string, @CurrentUser() user: AuthenticatedUser) {
    return { success: true, data: await this.reactions.getUserReaction(user.userId, movieId) };
  }
}
