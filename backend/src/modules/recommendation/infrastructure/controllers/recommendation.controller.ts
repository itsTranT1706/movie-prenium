import { Controller, Get, Req, Query, UseGuards } from '@nestjs/common';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetRecommendationsUseCase } from '../../application';

@UseGuards(TierGuard)
@Controller('recommendations')
export class RecommendationController {
  constructor(
    private readonly getRecommendationsUseCase: GetRecommendationsUseCase,
  ) {}

  @Get()
  async getRecommendations(@Req() req: any, @Query('limit') limit = 10) {
    const result = await this.getRecommendationsUseCase.execute({
      userId: req.user.userId,
      limit: Number(limit),
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    return {
      success: true,
      data: result.value.map((m) => {
        const releaseDateObj = m.releaseDate;
        return {
          id: m.id,
          externalId: m.externalId,
          slug: m.slug,
          title: m.title,
          originalTitle: m.originalTitle,
          mediaType: m.mediaType,
          posterUrl: m.posterUrl,
          backdropUrl: m.backdropUrl,
          logoUrl: m.logoUrl,
          rating: m.rating,
          year: releaseDateObj ? releaseDateObj.getFullYear() : undefined,
          releaseDate: releaseDateObj ? releaseDateObj.getFullYear().toString() : undefined,
          quality: m.quality || '',
          lang: m.lang || '',
          episodeCurrent: m.episodeCurrent || '',
          duration: m.duration,
          genres: m.genres || [],
        };
      }),
    };
  }
}
