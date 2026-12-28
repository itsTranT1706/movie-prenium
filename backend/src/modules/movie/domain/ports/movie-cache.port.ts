export interface MovieCachePort {
  /** Forgets every stored answer of the catalog, some of which are kept for up to an hour. */
  clear(): Promise<void>;
}

export const MOVIE_CACHE = Symbol('MOVIE_CACHE');
