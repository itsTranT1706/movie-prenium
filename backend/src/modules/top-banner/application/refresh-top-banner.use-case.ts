import { Injectable, Inject, Logger } from '@nestjs/common';
import { TOP_BANNER_REPOSITORY, TopBannerRepository } from '../domain';
import { MOVIE_PROVIDER, MovieProviderPort } from '@/modules/movie/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { dropTmdbImageFields } from '@/shared/infrastructure/cdn/cdn.util';

@Injectable()
export class RefreshTopBannerUseCase {
  private readonly logger = new Logger(RefreshTopBannerUseCase.name);

  constructor(
    @Inject(TOP_BANNER_REPOSITORY)
    private readonly topBannerRepository: TopBannerRepository,
    @Inject(MOVIE_PROVIDER)
    private readonly movieProvider: MovieProviderPort,
    private readonly prisma: PrismaService,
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
      const latestYear =
        latest.releaseDate instanceof Date
          ? latest.releaseDate.getFullYear().toString()
          : latest.releaseDate;

      const updated = await this.topBannerRepository.update(id, {
        description: latest.description ?? banner.description ?? undefined,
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

      // Also update the linked movie in movies table if movieId exists
      if (banner.movieId) {
        try {
          const movieData: any = {
            ...(latest.episodeCurrent && {
              episodeCurrent: latest.episodeCurrent,
            }),
            ...(latest.quality && { quality: latest.quality }),
            ...(latest.lang && { lang: latest.lang }),
            ...(latest.duration && { duration: latest.duration }),
            ...(latest.rating !== undefined && { rating: latest.rating }),
            ...(latest.posterUrl && { posterUrl: latest.posterUrl }),
            ...(latest.backdropUrl && { backdropUrl: latest.backdropUrl }),
            ...(latest.releaseDate && { releaseDate: latest.releaseDate }),
          };
          if (Object.keys(movieData).length > 0) {
            await this.prisma.movie.update({
              where: { id: banner.movieId },
              data: dropTmdbImageFields(movieData, ['posterUrl', 'backdropUrl']),
            });
            this.logger.log(
              `Also updated movies table for banner: ${banner.movieId}`,
            );
          }
        } catch (e: any) {
          this.logger.warn(`Failed to update movies table: ${e.message}`);
        }
      }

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
