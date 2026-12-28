import { CastMember } from '../entities/movie-record';

/** What a metadata provider (TMDB) adds to a movie. External picture links are re-hosted by the pipeline. */
export interface Enrichment {
  rating?: number;
  originalTitle?: string;
  imdbId?: string;
  originalLanguage?: string;
  trailerUrl?: string;
  /** External logo link, to be re-hosted. */
  logo?: string;
  /** Cast with EXTERNAL photo links in `profileUrl`; the pipeline re-hosts them. */
  cast: CastMember[];
}

export interface EnrichOptions {
  /** Fetch the cast (and the person lookups behind it). Default true; false skips it, `cast` is then empty. */
  withCast?: boolean;
}

export interface MovieEnricherPort {
  /** Null when the provider has nothing or fails. */
  enrich(tmdbId: string, mediaType: 'movie' | 'tv', options?: EnrichOptions): Promise<Enrichment | null>;
}

export const MOVIE_ENRICHER = Symbol('MOVIE_ENRICHER');
