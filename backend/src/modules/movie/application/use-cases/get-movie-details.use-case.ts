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
import { managedKindOf, sanitizeLogoPath } from '@/shared/infrastructure/cdn/cdn.util';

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

  /**
   * Re-hosts [sourceUrl] as the movie's main [kind] image. Returns our storage path, or undefined when there is nothing to
   * do (no source, or [current] is already our file) or the re-host failed.
   */
  private async rehostMain(
    sourceUrl: string | undefined,
    slug: string,
    kind: 'poster' | 'backdrop',
    current: string | undefined,
  ): Promise<string | undefined> {
    if (!sourceUrl || managedKindOf(current ?? '') === kind) return undefined;
    const stored = await this.imageService.processExternalImageUrl(sourceUrl, slug, kind);
    return typeof stored === 'string' && managedKindOf(stored) === kind ? stored : undefined;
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

      const tmdbId =
        options.tmdbIdEnrichment ||
        (movie.externalId && this.isTmdbId(movie.externalId)
          ? movie.externalId
          : null);

      // Chạy song song 3 API để tăng tốc độ tải
      const [kkImages, tmdbData, sources] = await Promise.all([
        // 2. Fetch images from KKPhim images API
        this.kkphimProvider.getMovieImages(slug).catch((e) => {
          this.logger.warn(`KKPhim images failed for ${slug}: ${e.message}`);
          return null;
        }),
        // 3. Fetch TMDB Enrichment
        (async () => {
          if (!tmdbId) return null;
          try {
            if (movie.mediaType === 'tv') {
              return await (this.tmdbProvider as any).getTVShowDetails?.(tmdbId);
            }
            return await this.tmdbProvider.getMovieDetails(tmdbId);
          } catch (e) {
            this.logger.warn(`TMDB enrichment failed for ${slug}: ${e.message}`);
            return null;
          }
        })(),
        // 4. Get streams ONLY from KKPhim
        (async () => {
          if (!options.preview) {
            return await this.streamingRegistry.getMovieStreams(
              slug,
              movie.mediaType,
            );
          }
          return [];
        })(),
      ]);

      if (kkImages) {
        // KKPhim's images API serves TMDB pictures. The database stores only our own paths, so each picture is re-hosted on
        // our storage first; if that fails the existing value stays (a TMDB link is never a fallback). The TMDB gallery
        // lists are not copied here: they are filled with re-hosted files by the backfill.
        const poster = await this.rehostMain(kkImages.posters[0], slug, 'poster', enrichedMovie.posterUrl);
        const backdrop = await this.rehostMain(kkImages.backdrops[0], slug, 'backdrop', enrichedMovie.backdropUrl);
        enrichedMovie = Movie.create(enrichedMovie.id, {
          ...enrichedMovie.getProps(),
          posterUrl: poster ?? enrichedMovie.posterUrl,
          backdropUrl: backdrop ?? enrichedMovie.backdropUrl,
        });
      }

      if (tmdbData) {
        // Fix: Đã thêm slug để xử lý nén và upload logo lên B2
        // Logos live under their own folder: sharing `movies/poster/{slug}` made the
        // "already uploaded" check hit the poster and return it as the logo.
        // Only a valid logo is kept (see isImageOfKind); anything else is "no logo", never another image.
        const storedLogo = sanitizeLogoPath(enrichedMovie.logoUrl);
        const logoUrl =
          (await this.imageService.processExternalImageUrl(
            sanitizeLogoPath(tmdbData.logoUrl),
            slug,
            'logo',
          )) || storedLogo;
        
        enrichedMovie = Movie.create(enrichedMovie.id, {
          ...enrichedMovie.getProps(),
          externalId: tmdbId ?? undefined,
          originalTitle:
            enrichedMovie.originalTitle || tmdbData.originalTitle,
          logoUrl,
          rating: tmdbData.rating || enrichedMovie.rating,
          cast: tmdbData.cast?.length ? tmdbData.cast : enrichedMovie.cast,
          updatedAt: new Date(),
        });
      }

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

      let sources: StreamSource[] = [];
      if (!options.preview) {
        sources = await this.streamingRegistry.getMovieStreams(
          '',
          tmdbData.mediaType,
        );
      }

      return Result.ok({ movie: tmdbData, sources });
    } catch (error) {
      this.logger.error(
        `Failed to fetch movie by TMDB ID ${tmdbId}: ${error.message}`,
      );
      return Result.fail(error as Error);
    }
  }
}
