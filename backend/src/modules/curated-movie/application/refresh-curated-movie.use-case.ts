import { Injectable, Inject, Logger } from '@nestjs/common';
import { CURATED_MOVIE_REPOSITORY, ICuratedMovieRepository } from '../domain';
import { MOVIE_PROVIDER, MovieProviderPort } from '@/modules/movie/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { dropTmdbImageFields } from '@/shared/infrastructure/cdn/cdn.util';

@Injectable()
export class RefreshCuratedMovieUseCase {
  private readonly logger = new Logger(RefreshCuratedMovieUseCase.name);

  constructor(
    @Inject(CURATED_MOVIE_REPOSITORY)
    private readonly repository: ICuratedMovieRepository,
    @Inject(MOVIE_PROVIDER)
    private readonly movieProvider: MovieProviderPort,
    private readonly prisma: PrismaService,
  ) {}

  async execute(id: string) {
    try {
      const movie = await this.repository.findById(id);

      if (!movie) {
        return {
          isFailure: true,
          error: { message: 'Movie not found in curated list' },
        };
      }

      const slug = movie.movie?.slug;
      if (!slug) {
        return {
          isFailure: true,
          error: { message: 'Movie has no slug to fetch from source' },
        };
      }

      this.logger.log(`Refreshing curated movie: ${slug} (slug: ${slug})`);

      const latest = await this.movieProvider.getMovieDetails(slug);

      if (!latest) {
        return {
          isFailure: true,
          error: {
            message: `Could not find movie "${slug}" on any provider`,
          },
        };
      }

      const usedProvider = latest.provider ?? 'unknown';
      this.logger.log(`Got metadata from provider: ${usedProvider}`);

      // Update the linked movie in movies table if movieId exists
      if (movie.movieId) {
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
              where: { id: movie.movieId },
              data: dropTmdbImageFields(movieData, ['posterUrl', 'backdropUrl']),
            });
            this.logger.log(
              `Updated movies table for curated movie: ${movie.movieId}`,
            );
          }
        } catch (e: any) {
          this.logger.warn(`Failed to update movies table: ${e.message}`);
        }
      }

      // Re-fetch to return updated data
      const updated = await this.repository.findById(id);

      this.logger.log(`Refreshed curated movie: ${slug}`);

      return { isFailure: false, value: updated };
    } catch (error: any) {
      this.logger.error(`Refresh failed for id ${id}: ${error.message}`);
      return {
        isFailure: true,
        error: {
          message: error.message || 'Failed to refresh movie from source',
        },
      };
    }
  }
}
