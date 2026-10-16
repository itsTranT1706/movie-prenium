import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  MovieProviderPort,
  MOVIE_PROVIDER,
  MovieRepositoryPort,
  MOVIE_REPOSITORY,
} from '../../domain';
import { MovieCastDTO } from '../dtos/movie-cast.dto';
import { TMDBMovieProvider } from '../../infrastructure/adapters/tmdb-movie.provider';
import { KKPhimMovieProvider } from '../../infrastructure/adapters';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { TMDBApiClient } from '@/shared/infrastructure/tmdb';
import { ImageService } from '@/modules/image/image.service';
import { mapWithConcurrency } from '@/shared/utils/map-with-concurrency';

@Injectable()
export class GetMovieCastUseCase {
  private readonly logger = new Logger(GetMovieCastUseCase.name);
  private readonly latinRegex = /^[\u0000-\u024F\u1E00-\u1EFF\s\.\-\']+$/;

  constructor(
    private readonly kkphimProvider: KKPhimMovieProvider,
    private readonly tmdbProvider: TMDBMovieProvider,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
    private readonly prisma: PrismaService,
    private readonly tmdbClient: TMDBApiClient,
    private readonly imageService: ImageService,
  ) {}

  async execute(movieId: string): Promise<Result<MovieCastDTO[]>> {
    try {
      this.logger.debug(`Fetching cast for movie: ${movieId}`);

      // 1. Resolve TMDB ID (check KKPhim and DB)
      const tmdbId = await this.resolveTmdbId(movieId);

      if (tmdbId) {
        const mediaType = await this.detectMediaType(movieId);
        const tmdbCast = await this.tmdbProvider.getMovieCast(
          tmdbId,
          mediaType,
        );

        if (tmdbCast && tmdbCast.length > 0) {
          // Convert all actor profileUrls to Cloudinary WebP
          for (const actor of tmdbCast) {
            actor.profileUrl =
              (await this.imageService.normalizeStoredUrl(actor.profileUrl)) ??
              null;
          }

          // Trigger background sync: using setTimeout to completely detach from current request cycle
          // Ensures it does not run concurrently with user's action and block the event loop
          setTimeout(() => {
            this.syncActorsToDatabase(movieId, tmdbCast).catch((err) => {
              this.logger.error(
                `Failed to sync actors to db for movie ${movieId}: ${err.message}`,
              );
            });
          }, 0);

          return Result.ok(tmdbCast);
        }
      }

      // 2. Fallback to source names from KKPhim
      const kkMovie = await this.kkphimProvider.getMovieDetails(movieId);
      const sourceNames = kkMovie
        ? this.normalizeCastToStringArray(kkMovie.cast)
        : [];

      return Result.ok(this.buildFallbackCast(sourceNames));
    } catch (error) {
      this.logger.error(
        `Failed to get cast for movie ${movieId}: ${error.message}`,
      );
      return Result.fail(error as Error);
    }
  }

  private normalizeCastToStringArray(cast: unknown): string[] {
    if (Array.isArray(cast)) {
      return cast
        .filter((n): n is string => typeof n === 'string')
        .map((n) => n.trim())
        .filter(Boolean);
    }
    if (typeof cast === 'string' && cast.trim()) {
      return cast
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);
    }
    return [];
  }

  private async resolveTmdbId(movieId: string): Promise<string | null> {
    const isNumeric = (s: any) => s && /^\d+$/.test(String(s));
    if (isNumeric(movieId)) return String(movieId);

    // 1. Try KKPhim
    try {
      const kkMovie = await this.kkphimProvider.getMovieDetails(movieId);
      if (kkMovie?.externalId && isNumeric(kkMovie.externalId)) {
        return String(kkMovie.externalId);
      }
    } catch (e) {}

    // 2. Try DB
    try {
      const dbMovie = await this.movieRepository.findBySlug(movieId);
      if (dbMovie?.externalId && isNumeric(dbMovie.externalId)) {
        return String(dbMovie.externalId);
      }
    } catch (e) {}

    return null;
  }

  private async detectMediaType(movieId: string): Promise<'movie' | 'tv'> {
    try {
      const kk = await this.kkphimProvider.getMovieDetails(movieId);
      if (kk?.mediaType) return kk.mediaType === 'tv' ? 'tv' : 'movie';
    } catch (e) {}
    return 'movie';
  }

  private buildFallbackCast(names: string[]): MovieCastDTO[] {
    return names.map(
      (name, index) =>
        new MovieCastDTO({
          id: index,
          name,
          originalName: name,
          character: 'Actor',
          profileUrl: null,
          order: index,
        }),
    );
  }

  private isValidLatinName(name: string | undefined): boolean {
    if (!name) return false;
    return this.latinRegex.test(name);
  }

  /** Max concurrent TMDB person lookups; keeps the burst small for the rate-limited TMDB API and the DB pool. */
  private static readonly PERSON_LOOKUP_CONCURRENCY = 4;

  /** Picks a Latin display name for an actor, asking TMDB for alternative names only when needed. */
  private async resolveLatinName(actor: MovieCastDTO): Promise<string | null> {
    if (this.isValidLatinName(actor.name)) return actor.name;
    if (this.isValidLatinName(actor.originalName)) return actor.originalName;
    try {
      const personDetails = await this.tmdbClient.getPersonDetails(actor.id);
      return personDetails?.also_known_as?.find((n) => this.isValidLatinName(n)) ?? null;
    } catch (e: any) {
      this.logger.warn(`Failed to fetch TMDB person details for actor ${actor.id}: ${e.message}`);
      return null;
    }
  }

  private async syncActorsToDatabase(
    movieId: string,
    cast: MovieCastDTO[],
  ): Promise<void> {
    try {
      // 1. Find local movie
      const dbMovie = await this.movieRepository.findBySlug(movieId);
      if (!dbMovie) return;

      // 2. Already synced? The cast endpoint is read on every page view; do not redo 20+ writes each time.
      const linked = await this.prisma.movie.findUnique({
        where: { id: dbMovie.id },
        select: { _count: { select: { actors: true } } },
      });
      if (linked && linked._count.actors > 0) return;

      // 3. Limit to top 20 cast members to avoid DB bloat; resolve names with bounded concurrency
      const topCast = cast.slice(0, 20);
      const names = await mapWithConcurrency(
        topCast,
        GetMovieCastUseCase.PERSON_LOOKUP_CONCURRENCY,
        (actor) => this.resolveLatinName(actor),
      );

      const named = topCast.flatMap((actor, i) => {
        const finalName = names[i];
        if (!finalName) {
          this.logger.debug(`Skipping actor ${actor.id} (${actor.name}) - No valid Latin name found`);
          return [];
        }
        return [{ actor, name: finalName }];
      });
      if (named.length === 0) return;

      // The database stores our own photo path only: re-host each TMDB photo on our storage (null if that fails).
      const resolved = await mapWithConcurrency(
        named,
        GetMovieCastUseCase.PERSON_LOOKUP_CONCURRENCY,
        async ({ actor, name }) => ({
          externalId: actor.id.toString(),
          name,
          profileUrl: await this.imageService.rehostActorPhoto(actor.id, actor.profileUrl),
        }),
      );

      // 4. Upsert all actors in one transaction (one round trip instead of one per actor), then connect
      const dbActors = await this.prisma.$transaction(
        resolved.map(({ externalId, name, profileUrl }) =>
          this.prisma.actor.upsert({
            where: { externalId },
            // a failed re-host (null) must not wipe a photo the actor already has
            update: { name, ...(profileUrl ? { profileUrl } : {}) },
            create: { externalId, name, profileUrl, alternativeNames: [] },
            select: { id: true },
          }),
        ),
      );

      await this.prisma.movie.update({
        where: { id: dbMovie.id },
        data: { actors: { connect: dbActors.map((a) => ({ id: a.id })) } },
      });
      this.logger.log(`Synced ${dbActors.length} actors for movie ${dbMovie.title}`);
    } catch (error) {
      this.logger.error(`Error syncing actors for movie ${movieId}:`, error);
    }
  }
}
