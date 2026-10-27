import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  MovieDetailResult,
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  StreamSource,
} from '../../domain';
import { StreamingProviderRegistry } from '../../infrastructure/adapters';

/** The movie is not in the catalog (yet): the sync cron has not stored it. */
export const MOVIE_NOT_FOUND = 'Movie not found';

/**
 * Get Movie Details Use Case
 *
 * Database only: the sync cron stores every field of a movie (KKPhim detail, TMDB enrichment, re-hosted images, cast), so
 * nothing about the movie is fetched or written here. Only the stream sources are read live from KKPhim, because the
 * episode list changes without the movie row changing.
 */
@Injectable()
export class GetMovieDetailsUseCase {
  private readonly logger = new Logger(GetMovieDetailsUseCase.name);

  constructor(
    @Inject(MOVIE_CATALOG_READER)
    private readonly reader: MovieCatalogReaderPort,
    private readonly streamingRegistry: StreamingProviderRegistry,
  ) {}

  /** [identifier] is a KKPhim slug, or a TMDB id (all digits). */
  async execute(
    identifier: string,
    options: { preview?: boolean } = {},
  ): Promise<Result<MovieDetailResult | null>> {
    try {
      const movie = await this.reader.find(identifier);
      if (!movie?.slug) return Result.fail(new Error(MOVIE_NOT_FOUND));

      let sources: StreamSource[] = [];
      if (!options.preview) {
        sources = await this.streamingRegistry.getMovieStreams(movie.slug, movie.mediaType).catch((e) => {
          this.logger.warn(`Stream sources failed for ${movie.slug}: ${e.message}`);
          return [];
        });
      }
      return Result.ok({ movie, sources });
    } catch (error) {
      this.logger.error(`Failed to load movie ${identifier}: ${(error as Error).message}`);
      return Result.fail(error as Error);
    }
  }
}
