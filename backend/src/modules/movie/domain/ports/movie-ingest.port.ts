/** Brings one movie up to date from its source, the same way the sync does, so its pictures stay on our storage. */
export interface MovieIngestPort {
  /** Null when the source no longer has the movie. */
  ingest(slug: string): Promise<{ id: string } | null>;
}

export const MOVIE_INGEST = Symbol('MOVIE_INGEST');
