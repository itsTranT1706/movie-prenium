import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  Movie,
  MovieDetailResult,
  MOVIE_PROVIDER,
  MovieProviderPort,
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
  StreamSource,
} from '../../domain';
import {
  StreamingProviderRegistry,
  TMDBMovieProvider,
  KKPhimMovieProvider,
} from '../../infrastructure/adapters';

/**
 * Get Movie Details Use Case
 * 
 * Refactored Architecture:
 * 1. Metadata source: KKPhim (primary provider).
 * 2. TMDB is used for enrichment (images, trailers, rating).
 * 3. Streaming: KKPhim native streams.
 */
@Injectable()
export class GetMovieDetailsUseCase {
  private readonly logger = new Logger(GetMovieDetailsUseCase.name);

  constructor(
    private readonly kkphimProvider: KKPhimMovieProvider,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
    private readonly streamingRegistry: StreamingProviderRegistry,
    private readonly tmdbProvider: TMDBMovieProvider,
  ) { }

  private isTmdbId(identifier: string): boolean {
    return /^\d+$/.test(identifier);
  }

  async execute(
    identifier: string,
    options: { preview?: boolean; tmdbIdEnrichment?: string } = {},
  ): Promise<Result<MovieDetailResult | null>> {
    if (this.isTmdbId(identifier)) {
      return this.executeWithTmdb(identifier, options);
    } else {
      return this.executeWithSlug(identifier, options);
    }
  }

  private async executeWithSlug(
    slug: string,
    options: { preview?: boolean; tmdbIdEnrichment?: string } = {},
  ): Promise<Result<MovieDetailResult | null>> {
    try {
      this.logger.debug(`Fetching movie by slug: ${slug} (preview: ${options.preview})`);

      // 1. Get metadata from KKPhim
      const movie = await this.kkphimProvider.getMovieDetails(slug);

      if (!movie) {
        return Result.fail(new Error('Movie not found on KKPhim'));
      }

      let enrichedMovie = movie;

      // 2. Enrich with TMDB
      const tmdbId = options.tmdbIdEnrichment || (movie.externalId && this.isTmdbId(movie.externalId) ? movie.externalId : null);
      
      if (tmdbId) {
        try {
          let tmdbData: Movie | null = null;
          if (movie.mediaType === 'tv') {
            tmdbData = await (this.tmdbProvider as any).getTVShowDetails?.(tmdbId);
          } else {
            tmdbData = await this.tmdbProvider.getMovieDetails(tmdbId);
          }

          if (tmdbData) {
            enrichedMovie = Movie.create(movie.id, {
              ...movie.getProps(),
              externalId: tmdbId,
              originalTitle: tmdbData.originalTitle || movie.originalTitle,
              posterUrl: tmdbData.posterUrl || movie.posterUrl,
              backdropUrl: tmdbData.backdropUrl || movie.backdropUrl,
              logoUrl: tmdbData.logoUrl || movie.logoUrl,
              backdrops: tmdbData.backdrops?.length ? tmdbData.backdrops : movie.backdrops,
              posters: tmdbData.posters?.length ? tmdbData.posters : movie.posters,
              rating: tmdbData.rating || movie.rating,
              cast: tmdbData.cast?.length ? tmdbData.cast : movie.cast,
              updatedAt: new Date(),
            });
          }
        } catch (e) {
          this.logger.warn(`TMDB enrichment failed for ${slug}: ${e.message}`);
        }
      }

      // 3. Get streams ONLY from KKPhim
      const sources = await this.streamingRegistry.getMovieStreams(slug, movie.mediaType);

      // 4. Save/Cache
      await this.movieRepository.save(enrichedMovie);

      return Result.ok({ movie: enrichedMovie, sources });
    } catch (error) {
      this.logger.error(`Failed to fetch movie by slug ${slug}: ${error.message}`);
      return Result.fail(error as Error);
    }
  }

  private async executeWithTmdb(
    tmdbId: string,
    options: { preview?: boolean } = {},
  ): Promise<Result<MovieDetailResult | null>> {
    try {
      const cachedMovie = await this.movieRepository.findByExternalId(tmdbId);
      if (cachedMovie?.slug) {
        return this.executeWithSlug(cachedMovie.slug, options);
      }

      const tmdbData = await this.tmdbProvider.getMovieDetails(tmdbId);
      if (!tmdbData) return Result.fail(new Error('Movie not found on TMDB'));

      const sources = await this.streamingRegistry.getMovieStreams(tmdbData.slug || '', tmdbData.mediaType);

      return Result.ok({ movie: tmdbData, sources });
    } catch (error) {
      this.logger.error(`Failed to fetch movie by TMDB ID ${tmdbId}: ${error.message}`);
      return Result.fail(error as Error);
    }
  }
}
