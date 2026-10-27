import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { TMDBApiClient } from '@/shared/infrastructure/tmdb';
import { ImageService } from '@/modules/image/image.service';
import { mapWithConcurrency } from '@/shared/utils/map-with-concurrency';
import { MovieCastDTO } from '../../application/dtos/movie-cast.dto';
import { TMDBMovieProvider } from '../adapters/tmdb-movie.provider';

/** Cast entry as stored on the movie: our own photo path only, never a TMDB link. */
export interface StoredCastMember {
  id: number;
  name: string;
  originalName: string;
  character: string;
  profileUrl: string | null;
  order: number;
}

const TOP_CAST = 20;
/** Max concurrent TMDB person lookups; keeps the burst small for the rate-limited TMDB API and the DB pool. */
const PERSON_LOOKUP_CONCURRENCY = 4;
const LATIN = /^[\u0000-ɏḀ-ỿ\s\.\-\']+$/;

/**
 * Builds the cast of one movie for the sync cron: asks TMDB for the credits, re-hosts every photo on our storage, links
 * the Actor rows and returns the entries the detail page shows. Readers never call TMDB for the cast.
 */
@Injectable()
export class MovieCastIngestService {
  private readonly logger = new Logger(MovieCastIngestService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tmdbProvider: TMDBMovieProvider,
    private readonly tmdbClient: TMDBApiClient,
    private readonly imageService: ImageService,
  ) {}

  /** Returns the stored cast (empty when TMDB has none) and links the Actor rows to [movieId]. */
  async ingest(movieId: string, tmdbId: string, mediaType: 'movie' | 'tv'): Promise<StoredCastMember[]> {
    const tmdbCast = await this.tmdbProvider.getMovieCast(tmdbId, mediaType);
    if (!tmdbCast.length) return [];
    const top = tmdbCast.slice(0, TOP_CAST);

    const stored = await mapWithConcurrency(top, PERSON_LOOKUP_CONCURRENCY, async (actor) => ({
      actor,
      photo: await this.imageService.rehostActorPhoto(actor.id, actor.profileUrl),
    }));
    const members: StoredCastMember[] = stored.map(({ actor, photo }, i) => ({
      id: actor.id,
      name: actor.name,
      originalName: actor.originalName,
      character: actor.character,
      profileUrl: photo,
      order: actor.order ?? i,
    }));

    await this.linkActors(movieId, top, stored.map((s) => s.photo));
    return members;
  }

  private isLatin(name: string | undefined): boolean {
    return !!name && LATIN.test(name);
  }

  /** Picks a Latin display name for an actor, asking TMDB for alternative names only when needed. */
  private async resolveLatinName(actor: MovieCastDTO): Promise<string | null> {
    if (this.isLatin(actor.name)) return actor.name;
    if (this.isLatin(actor.originalName)) return actor.originalName;
    try {
      const person = await this.tmdbClient.getPersonDetails(actor.id);
      return person?.also_known_as?.find((n: string) => this.isLatin(n)) ?? null;
    } catch (e: any) {
      this.logger.warn(`TMDB person lookup failed for actor ${actor.id}: ${e.message}`);
      return null;
    }
  }

  private async linkActors(movieId: string, cast: MovieCastDTO[], photos: (string | null)[]): Promise<void> {
    try {
      const names = await mapWithConcurrency(cast, PERSON_LOOKUP_CONCURRENCY, (a) => this.resolveLatinName(a));
      const rows = cast.flatMap((actor, i) =>
        names[i] ? [{ externalId: String(actor.id), name: names[i] as string, profileUrl: photos[i] }] : [],
      );
      if (!rows.length) return;
      const actors = await this.prisma.$transaction(
        rows.map(({ externalId, name, profileUrl }) =>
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
        where: { id: movieId },
        data: { actors: { set: actors.map((a) => ({ id: a.id })) } },
      });
    } catch (error: any) {
      this.logger.error(`Linking actors failed for movie ${movieId}: ${error.message}`);
    }
  }
}
