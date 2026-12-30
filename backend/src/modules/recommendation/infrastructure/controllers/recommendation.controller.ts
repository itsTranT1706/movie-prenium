import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetMatchUseCase, GetRecommendationsUseCase, RecommendationsQuery } from '../../application';

@UseGuards(TierGuard)
@Controller('recommendations')
export class RecommendationController {
  constructor(
    private readonly getMovies: GetRecommendationsUseCase,
    private readonly getMatch: GetMatchUseCase,
  ) {}

  /** How well a movie, by id or slug, fits the user. `data` is null while that cannot be told. */
  @Get('match/:movie')
  async match(@CurrentUser() user: AuthenticatedUser, @Param('movie') movie: string) {
    return { success: true, data: await this.getMatch.execute(user.userId, movie) };
  }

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
