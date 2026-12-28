import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetRecommendationsUseCase, RecommendationsQuery } from '../../application';

@UseGuards(TierGuard)
@Controller('recommendations')
export class RecommendationController {
  constructor(private readonly getMovies: GetRecommendationsUseCase) {}

  @Get()
  async getRecommendations(@CurrentUser() user: AuthenticatedUser, @Query() { limit }: RecommendationsQuery) {
    const movies = await this.getMovies.execute(user.userId, limit);
    return {
      success: true,
      data: movies.map(({ releaseDate, ...movie }) => ({
        ...movie,
        year: releaseDate?.getFullYear(),
        releaseDate: releaseDate?.getFullYear().toString(),
        quality: movie.quality ?? '',
        lang: movie.lang ?? '',
        episodeCurrent: movie.episodeCurrent ?? '',
      })),
    };
  }
}
