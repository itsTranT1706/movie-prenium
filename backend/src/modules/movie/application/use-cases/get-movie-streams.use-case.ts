import { Injectable, Inject, Logger } from '@nestjs/common';
import {
  StreamSource,
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
} from '../../domain';
import {
  StreamingProviderRegistry,
  TMDBMovieProvider,
} from '../../infrastructure/adapters';
import { Result } from '@/shared/domain';

/**
 * Get Movie Streams Use Case
 *
 * Fetches streaming sources from KKPhim for a specific movie.
 * Requires movie to exist in repository to determine mediaType.
 * Implements graceful error handling for streaming unavailability.
 *
 * Requirements: 3.1, 3.3, 3.4, 8.2
 */
@Injectable()
export class GetMovieStreamsUseCase {
  private readonly logger = new Logger(GetMovieStreamsUseCase.name);

  constructor(
    private readonly streamingRegistry: StreamingProviderRegistry,
    private readonly tmdbProvider: TMDBMovieProvider,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  /**
   * Execute the use case
   * @param tmdbId - TMDB movie/series ID
   * @returns Result with stream sources or error if unavailable
   */
  async execute(tmdbId: string): Promise<Result<StreamSource[]>> {
    try {
      this.logger.debug(`Executing GetMovieStreams for TMDB ID: ${tmdbId}`);

      // 1. Get movie details (from DB or TMDB) to get title and mediaType
      let movie = await this.movieRepository.findByExternalId(tmdbId);

      // Fallback to TMDB if not in DB (e.g. from actor's movie list)
      if (!movie) {
        this.logger.debug(`Movie ${tmdbId} not in DB, fetching from TMDB...`);
        movie = await this.tmdbProvider.getMovieDetails(tmdbId);
        // If not found as movie, try as TV show
        if (!movie) {
          movie = await this.tmdbProvider.getTVShowDetails(tmdbId);
        }
      }

      if (!movie) {
        this.logger.warn(`Movie not found for ID: ${tmdbId}`);
        return Result.fail(new Error('Movie not found'));
      }

      const allSources: StreamSource[] = [];

      // 2. Fetch from KKPhim (Native TMDB ID support)
      const kkphimAdapter = this.streamingRegistry.getProviderByName('kkphim');
      if (kkphimAdapter) {
        try {
          const kkSources = await kkphimAdapter.getStreamSources(
            tmdbId,
            movie.mediaType,
          );
          if (kkSources) allSources.push(...kkSources);
        } catch (e) {
          this.logger.warn(`KKPhim stream fetch failed: ${e.message}`);
        }
      }

      // 3. Handle other providers if needed (currently disabled as only KKPhim reliably supports TMDB ID)

      if (allSources.length === 0) {
        this.logger.debug(
          `No streaming sources found for ${tmdbId} across all providers`,
        );
        return Result.fail(new Error('Streaming not available'));
      }

      return Result.ok(allSources);
    } catch (error) {
      // Log error but return graceful failure message
      this.logger.warn(
        `Failed to fetch streaming sources for ${tmdbId}: ${error.message}`,
      );
      return Result.fail(new Error('Streaming not available'));
    }
  }
}
