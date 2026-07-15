import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  Movie,
  MOVIE_PROVIDER,
  MovieProviderPort,
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
} from '../../domain';
import { MovieCollectionDTO } from '../dtos/movie-collection.dto';
import {
  TMDBMovieProvider,
  StreamingProviderRegistry,
} from '../../infrastructure/adapters';

/**
 * Get Movie Collection Use Case
 *
 * Uses TMDB Collections to find all parts of a movie series/franchise.
 * Automatically resolves slugs for missing parts using KKPhim's TMDB ID search.
 */
@Injectable()
export class GetMovieCollectionUseCase {
  private readonly logger = new Logger(GetMovieCollectionUseCase.name);

  constructor(
    @Inject(MOVIE_PROVIDER) private readonly movieProvider: MovieProviderPort,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
    private readonly tmdbProvider: TMDBMovieProvider,
    private readonly streamingRegistry: StreamingProviderRegistry,
  ) {}

  async execute(
    tmdbId: string,
    mediaType: 'movie' | 'tv' = 'movie',
  ): Promise<Result<MovieCollectionDTO | null>> {
    try {
      this.logger.debug(
        `Fetching collection for TMDB ID: ${tmdbId}, mediaType: ${mediaType}`,
      );

      if (mediaType === 'tv') {
        // TV Shows don't have TMDB "Collections", they have "Seasons".
        // For now, we can fetch the TV show details and return its seasons as parts,
        // or just return null to avoid the ID collision bug.
        // Let's implement TV seasons soon. For now, returning null fixes the bug
        // where a TV show fetches a movie's collection due to ID collision.
        return Result.ok(null);
      }

      // 1. Check if the movie belongs to any collection
      const collectionInfo =
        await this.tmdbProvider.belongsToCollection(tmdbId);
      if (!collectionInfo) {
        this.logger.debug(`Movie ${tmdbId} does not belong to any collection`);
        return Result.ok(null);
      }

      // 2. Fetch full collection details from TMDB
      const collection = await this.tmdbProvider.getMovieCollection(
        collectionInfo.id,
      );
      if (!collection) {
        return Result.ok(null);
      }

      // 3. Resolve system slugs for each part in the collection
      const partsWithSlugs = await Promise.all(
        collection.parts.map(async (part: Movie) => {
          const partTmdbId = part.externalId;
          if (!partTmdbId) return part;

          // Strategy A: Check local database first
          const inDb = await this.movieRepository.findByExternalId(partTmdbId);
          if (inDb && inDb.slug) {
            this.logger.debug(
              `Found collection part ${partTmdbId} in DB: ${inDb.slug}`,
            );
            return inDb;
          }

          // Strategy B: Resolve slug via KKPhim (which supports TMDB ID lookup)
          const kkphimAdapter =
            this.streamingRegistry.getProviderByName('kkphim');
          if (kkphimAdapter) {
            try {
              this.logger.debug(
                `Resolving slug for collection part ${partTmdbId} via KKPhim`,
              );

              // Try movie then TV
              const kkphimResult =
                (await (kkphimAdapter as any).getMovieDetailsByTmdbId?.(
                  partTmdbId,
                  'movie',
                )) ||
                (await (kkphimAdapter as any).getMovieDetailsByTmdbId?.(
                  partTmdbId,
                  'tv',
                ));

              if (
                kkphimResult &&
                kkphimResult.movie &&
                kkphimResult.movie.slug
              ) {
                this.logger.debug(
                  `Resolved slug for ${partTmdbId}: ${kkphimResult.movie.slug}`,
                );

                // Return a movie entity with the resolved slug
                return Movie.create(part.id, {
                  ...part.getProps(),
                  slug: kkphimResult.movie.slug,
                  provider: 'kkphim', // Mark as found via KKPhim
                });
              }
            } catch (e) {
              this.logger.warn(
                `Slug resolution failed for part ${partTmdbId}: ${e.message}`,
              );
            }
          }

          return part; // Return as is if no slug found
        }),
      );

      return Result.ok(
        new MovieCollectionDTO({
          id: collection.id,
          name: collection.name,
          overview: collection.overview,
          posterPath: collection.posterPath,
          backdropPath: collection.backdropPath,
          parts: partsWithSlugs,
        }),
      );
    } catch (error) {
      this.logger.error(`Failed to get movie collection: ${error.message}`);
      return Result.fail(error as Error);
    }
  }
}
