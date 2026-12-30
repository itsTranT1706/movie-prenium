import { Inject, Injectable, Logger } from '@nestjs/common';
import { TMDBApiClient } from '@/shared/infrastructure/tmdb';
import { mapWithConcurrency } from '@/shared/utils/map-with-concurrency';
import { isLatin } from '@/shared/utils/is-latin';
import {
  CastMember,
  Enrichment,
  EnrichOptions,
  MOVIE_METADATA,
  MovieCastMember,
  MovieCredits,
  MovieEnricherPort,
  MovieMetadataPort,
} from '../../domain';

const TOP_CAST = 20;
/** Max concurrent TMDB person lookups; keeps the burst small for the rate-limited TMDB API. */
const PERSON_LOOKUP_CONCURRENCY = 4;

/** MovieEnricherPort over TMDB: details (rating, ids, trailer, logo) and the top cast with a Latin display name each. */
@Injectable()
export class TmdbMovieEnricher implements MovieEnricherPort {
  private readonly logger = new Logger(TmdbMovieEnricher.name);

  constructor(
    @Inject(MOVIE_METADATA) private readonly tmdb: MovieMetadataPort,
    private readonly tmdbClient: TMDBApiClient,
  ) {}

  async enrich(tmdbId: string, mediaType: 'movie' | 'tv', options: EnrichOptions = {}): Promise<Enrichment | null> {
    const withCast = options.withCast ?? true;
    try {
      const [details, cast] = await Promise.all([
        (mediaType === 'tv' ? this.tmdb.getTVShowDetails(tmdbId) : this.tmdb.getMovieDetails(tmdbId)).catch(() => null),
        withCast
          ? this.tmdb.getMovieCast(tmdbId, mediaType).catch(() => [] as MovieCastMember[])
          : Promise.resolve([] as MovieCastMember[]),
      ]);
      if (!details && !cast.length) return null;
      return {
        rating: details?.rating,
        originalTitle: details?.originalTitle,
        imdbId: details?.imdbId,
        originalLanguage: details?.originalLanguage,
        trailerUrl: details?.trailerUrl,
        logo: details?.logoUrl,
        cast: withCast ? await this.buildCast(cast.slice(0, TOP_CAST)) : [],
      };
    } catch (e) {
      this.logger.warn(`TMDB enrichment failed for ${tmdbId}: ${(e as Error).message}`);
      return null;
    }
  }

  async credits(tmdbId: string, mediaType: 'movie' | 'tv', season?: number): Promise<MovieCredits> {
    const [cast, directors] = await Promise.all([
      this.tmdb.getMovieCast(tmdbId, mediaType).then((all) => this.buildCast(all.slice(0, TOP_CAST))),
      this.tmdb.getDirectors(tmdbId, mediaType, season),
    ]);
    return { cast, directors };
  }

  private async buildCast(top: MovieCastMember[]): Promise<CastMember[]> {
    const names = await mapWithConcurrency(top, PERSON_LOOKUP_CONCURRENCY, (a) => this.resolveLatinName(a));
    return top.map((a, i) => ({
      id: a.id,
      name: a.name,
      originalName: a.originalName,
      character: a.character,
      profileUrl: a.profileUrl ?? null,
      order: a.order ?? i,
      actorName: names[i],
    }));
  }

  /** A Latin display name for an actor, asking TMDB for alternative names only when needed. */
  private async resolveLatinName(actor: MovieCastMember): Promise<string | null> {
    if (isLatin(actor.name)) return actor.name;
    if (isLatin(actor.originalName)) return actor.originalName;
    try {
      const person = await this.tmdbClient.getPersonDetails(actor.id);
      return person?.also_known_as?.find(isLatin) ?? null;
    } catch (e) {
      this.logger.warn(`TMDB person lookup failed for actor ${actor.id}: ${(e as Error).message}`);
      return null;
    }
  }
}
