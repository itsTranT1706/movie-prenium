import { Injectable, Logger } from '@nestjs/common';
import { TMDBApiClient } from '@/shared/infrastructure/tmdb';
import { mapWithConcurrency } from '@/shared/utils/map-with-concurrency';
import { MovieCastDTO } from '../../application/dtos/movie-cast.dto';
import { CastMember, EnrichOptions, Enrichment, MovieEnricherPort } from '../../domain/catalog';
import { TMDBMovieProvider } from './tmdb-movie.provider';

const TOP_CAST = 20;
/** Max concurrent TMDB person lookups; keeps the burst small for the rate-limited TMDB API. */
const PERSON_LOOKUP_CONCURRENCY = 4;
const LATIN = /^[\u0000-ɏḀ-ỿ\s\.\-\']+$/;
const isLatin = (name?: string) => !!name && LATIN.test(name);

/** MovieEnricherPort over TMDB: details (rating, ids, trailer, logo) and the top cast with a Latin display name each. */
@Injectable()
export class TmdbMovieEnricher implements MovieEnricherPort {
  private readonly logger = new Logger(TmdbMovieEnricher.name);

  constructor(
    private readonly tmdb: TMDBMovieProvider,
    private readonly tmdbClient: TMDBApiClient,
  ) {}

  async enrich(tmdbId: string, mediaType: 'movie' | 'tv', options: EnrichOptions = {}): Promise<Enrichment | null> {
    const withCast = options.withCast ?? true;
    try {
      const [details, cast] = await Promise.all([
        (mediaType === 'tv' ? this.tmdb.getTVShowDetails(tmdbId) : this.tmdb.getMovieDetails(tmdbId)).catch(() => null),
        withCast ? this.tmdb.getMovieCast(tmdbId, mediaType).catch(() => [] as MovieCastDTO[]) : Promise.resolve([] as MovieCastDTO[]),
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
    } catch (e: any) {
      this.logger.warn(`TMDB enrichment failed for ${tmdbId}: ${e.message}`);
      return null;
    }
  }

  private async buildCast(top: MovieCastDTO[]): Promise<CastMember[]> {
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
  private async resolveLatinName(actor: MovieCastDTO): Promise<string | null> {
    if (isLatin(actor.name)) return actor.name;
    if (isLatin(actor.originalName)) return actor.originalName;
    try {
      const person = await this.tmdbClient.getPersonDetails(actor.id);
      return person?.also_known_as?.find((n: string) => isLatin(n)) ?? null;
    } catch (e: any) {
      this.logger.warn(`TMDB person lookup failed for actor ${actor.id}: ${e.message}`);
      return null;
    }
  }
}
