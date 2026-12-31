import { MovieRecord } from '../entities/movie-record';

/**
 * Write side of the movie catalog: the ONLY way movies enter the store. Used by the sync pipeline and by the exclusive module.
 * `upsert` persists the record exactly as given (the caller merges with the stored record first), creating or updating
 * by slug, and links the actor profiles of `record.cast`.
 */
export interface MovieCatalogWriterPort {
  findBySlug(slug: string): Promise<MovieRecord | null>;
  /** Leaves a movie we host untouched. */
  upsert(record: MovieRecord): Promise<{ id: string; created: boolean }>;
  /** Id of the movie we host that this is: the same slug, or the same TMDB title and year. Null when we host none. */
  findHosted(movie: Pick<MovieRecord, 'slug'> & Partial<MovieRecord>): Promise<string | null>;
  /** Stores a movie that only our own CMS has: it stays out of the ordinary lists. Returns its id. */
  createExclusive(record: MovieRecord): Promise<string>;
  /** Writes new details to a movie that only our own CMS has. False when it is no longer one. */
  updateExclusive(id: string, record: MovieRecord): Promise<boolean>;
  /** Writes what depends on the videos of such a movie, leaving out what is not known. False when nothing changed. */
  updateHostedVideo(id: string, video: { quality?: string; episodeCurrent: string }): Promise<boolean>;
  /** Works out again which languages such a movie has, from its sound tracks and subtitles. False when nothing changed. */
  refreshLanguages(id: string): Promise<boolean>;
  /** Stored movies that still need the full ingest (syncedAt empty) and that we do not host, newest KKPhim update first. */
  findUnsynced(limit: number): Promise<{ id: string; slug: string }[]>;
  /** A "notify me" placeholder (a movie somebody favourited before its release) takes its real slug, so the next upsert fills that row. */
  assignSlug(id: string, slug: string): Promise<void>;
  /** Marks a movie as fully ingested (also used for movies that no longer exist at the source). */
  markSynced(id: string, at?: Date): Promise<void>;
}

export const MOVIE_CATALOG_WRITER = Symbol('MOVIE_CATALOG_WRITER');
