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
import { ImageService } from '@/modules/image/image.service';

import { EventEmitter2 } from '@nestjs/event-emitter';
import { MovieSavedEvent } from '@/shared/domain/events/movie.events';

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
    private readonly eventEmitter: EventEmitter2,
    private readonly imageService: ImageService,
  ) {}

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
      this.logger.debug(
        `Fetching movie by slug: ${slug} (preview: ${options.preview})`,
      );

      // 1. Get metadata from KKPhim
      let movie = await this.kkphimProvider.getMovieDetails(slug);

      // If NOT found by slug, but we have a tmdbIdEnrichment, try looking up by TMDB ID on KKPhim!
      if (!movie && options.tmdbIdEnrichment) {
        this.logger.debug(
          `Movie not found by slug "${slug}". Trying TMDB ID lookup for "${options.tmdbIdEnrichment}" on KKPhim.`,
        );
        movie =
          (await this.kkphimProvider.getMovieDetailsByTmdbId(
            options.tmdbIdEnrichment,
            'movie',
          )) ||
          (await this.kkphimProvider.getMovieDetailsByTmdbId(
            options.tmdbIdEnrichment,
            'tv',
          ));

        if (movie && movie.slug) {
          this.logger.debug(
            `Resolved correct KKPhim slug "${movie.slug}" for TMDB ID "${options.tmdbIdEnrichment}"`,
          );
          slug = movie.slug;
        }
      }

      if (!movie) {
        return Result.fail(new Error('Movie not found on KKPhim'));
      }

      let enrichedMovie = movie;

      // 2. Fetch images from KKPhim images API
      const kkImages = await this.kkphimProvider.getMovieImages(slug);
      if (kkImages) {
        enrichedMovie = Movie.create(movie.id, {
          ...movie.getProps(),
          posterUrl: kkImages.posters.length
            ? kkImages.posters[0]
            : movie.posterUrl,
          backdropUrl: kkImages.backdrops.length
            ? kkImages.backdrops[0]
            : movie.backdropUrl,
          backdrops: kkImages.backdrops.length
            ? kkImages.backdrops
            : movie.backdrops,
          posters: kkImages.posters.length ? kkImages.posters : movie.posters,
        });
      }

      // 3. Enrich with TMDB (metadata only — images come from KKPhim)
      const tmdbId =
        options.tmdbIdEnrichment ||
        (movie.externalId && this.isTmdbId(movie.externalId)
          ? movie.externalId
          : null);

      if (tmdbId) {
        try {
          let tmdbData: Movie | null = null;
          if (movie.mediaType === 'tv') {
            tmdbData = await (this.tmdbProvider as any).getTVShowDetails?.(
              tmdbId,
            );
          } else {
            tmdbData = await this.tmdbProvider.getMovieDetails(tmdbId);
          }

          if (tmdbData) {
            const logoUrl =
              (await this.imageService.processExternalImageUrl(tmdbData.logoUrl)) ||
              enrichedMovie.logoUrl;
            enrichedMovie = Movie.create(enrichedMovie.id, {
              ...enrichedMovie.getProps(),
              externalId: tmdbId,
              originalTitle:
                enrichedMovie.originalTitle || tmdbData.originalTitle,
              logoUrl,
              rating: tmdbData.rating || enrichedMovie.rating,
              cast: tmdbData.cast?.length ? tmdbData.cast : enrichedMovie.cast,
              updatedAt: new Date(),
            });
          }
        } catch (e) {
          this.logger.warn(`TMDB enrichment failed for ${slug}: ${e.message}`);
        }
      }

      // 3. Get streams ONLY from KKPhim
      const sources = await this.streamingRegistry.getMovieStreams(
        slug,
        movie.mediaType,
      );

      // 4. Save/Cache
      const savedMovie = await this.movieRepository.save(enrichedMovie);

      // 5. Trigger Collection Auto-Grouping
      if (savedMovie.mediaType === 'tv') {
        this.eventEmitter.emit(
          'movie.saved',
          new MovieSavedEvent(savedMovie.id, savedMovie.mediaType),
        );
      }

      return Result.ok({ movie: savedMovie, sources });
    } catch (error) {
      this.logger.error(
        `Failed to fetch movie by slug ${slug}: ${error.message}`,
      );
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

      // Resolve slug and metadata via KKPhim first!
      const kkMovie =
        (await this.kkphimProvider.getMovieDetailsByTmdbId(tmdbId, 'movie')) ||
        (await this.kkphimProvider.getMovieDetailsByTmdbId(tmdbId, 'tv'));

      if (kkMovie && kkMovie.slug) {
        this.logger.debug(
          `Resolved slug "${kkMovie.slug}" for TMDB ID "${tmdbId}" via KKPhim`,
        );
        return this.executeWithSlug(kkMovie.slug, options);
      }

      const tmdbData = await this.tmdbProvider.getMovieDetails(tmdbId);
      if (!tmdbData) return Result.fail(new Error('Movie not found on TMDB'));

      const sources = await this.streamingRegistry.getMovieStreams(
        '',
        tmdbData.mediaType,
      );

      return Result.ok({ movie: tmdbData, sources });
    } catch (error) {
      this.logger.error(
        `Failed to fetch movie by TMDB ID ${tmdbId}: ${error.message}`,
      );
      return Result.fail(error as Error);
    }
  }
}
