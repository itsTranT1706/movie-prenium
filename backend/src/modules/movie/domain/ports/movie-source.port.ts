import { MovieRecord } from '../entities/movie-record';

/** A movie as the source describes it: the canonical record, plus the external picture links still to be re-hosted. */
export interface SourceMovie {
  record: MovieRecord;
  /** External picture links; the pipeline re-hosts them and writes our own paths into the record. */
  images: {
    poster?: string;
    backdrop?: string;
    /** Higher quality gallery served by the source (TMDB pictures); first entry is preferred. */
    posters: string[];
    backdrops: string[];
  };
}

/** One entry of the source's "recently updated" list: just enough to decide what changed. */
export interface SourceListItem {
  slug: string;
  name: string;
  kind?: string;
  episodeCurrent?: string;
  lang?: string;
  status?: string;
  tmdbId?: string;
  modifiedAt: Date;
  /** The list data as a stub record, stored when the full detail cannot be fetched right now. */
  stub: SourceMovie;
}

/** Where movies come from (KKPhim). Returns null/empty when the source has nothing or fails. */
export interface MovieSourcePort {
  /** [options.withImages] (default true): false skips the images API; the posters/backdrops lists are then empty. */
  fetch(slug: string, options?: { withImages?: boolean }): Promise<SourceMovie | null>;
  /** One page (1-based) of recently updated movies, newest first; empty array at the end. */
  recentlyUpdated(page: number): Promise<SourceListItem[]>;
}

export const MOVIE_SOURCE = Symbol('MOVIE_SOURCE');
