import { Injectable, Inject, Logger } from '@nestjs/common';
import { TOP_BANNER_REPOSITORY, TopBannerRepository } from '../domain';
import { MOVIE_PROVIDER, MovieProviderPort } from '@/modules/movie/domain';

@Injectable()
export class RefreshTopBannerUseCase {
  private readonly logger = new Logger(RefreshTopBannerUseCase.name);

  constructor(
    @Inject(TOP_BANNER_REPOSITORY)
    private readonly topBannerRepository: TopBannerRepository,
    @Inject(MOVIE_PROVIDER)
    private readonly movieProvider: MovieProviderPort,
  ) {}

  async execute(id: string) {
    try {
      const banner = await this.topBannerRepository.findById(id);

      if (!banner) {
        return { isFailure: true, error: { message: 'Banner not found' } };
      }

      if (!banner.slug) {
        return {
          isFailure: true,
          error: { message: 'Banner has no slug to fetch from source' },
        };
      }

      this.logger.log(
        `Refreshing top banner: ${banner.title} (slug: ${banner.slug})`,
      );

      const latest = await this.movieProvider.getMovieDetails(banner.slug);

      if (!latest) {
        return {
          isFailure: true,
          error: { message: `Could not find "${banner.slug}" on any provider` },
        };
      }

      const usedProvider = latest.provider ?? 'unknown';
      this.logger.log(`Got metadata from provider: ${usedProvider}`);

      // Convert Date to Year string if needed
      const latestYear = (
        latest.releaseDate instanceof Date
          ? latest.releaseDate.getFullYear().toString()
          : latest.releaseDate
      ) as string | undefined;

      const updated = await this.topBannerRepository.update(id, {
        episodeCurrent:
          latest.episodeCurrent ?? banner.episodeCurrent ?? undefined,
        quality: latest.quality ?? banner.quality ?? undefined,
        lang: latest.lang ?? banner.lang ?? undefined,
        duration: latest.duration ?? banner.duration ?? undefined,
        rating: latest.rating ?? banner.rating ?? undefined,
        posterUrl: latest.posterUrl ?? banner.posterUrl ?? undefined,
        backdropUrl: latest.backdropUrl ?? banner.backdropUrl ?? undefined,
        releaseDate: latestYear ?? banner.releaseDate ?? undefined,
      });

      this.logger.log(
        `Refreshed banner: ${banner.title} → episodeCurrent: ${updated.episodeCurrent}, quality: ${updated.quality}, lang: ${updated.lang}`,
      );

      return { isFailure: false, value: updated };
    } catch (error: any) {
      this.logger.error(`Refresh banner failed for id ${id}: ${error.message}`);
      return {
        isFailure: true,
        error: {
          message: error.message || 'Failed to refresh banner from source',
        },
      };
    }
  }
}
