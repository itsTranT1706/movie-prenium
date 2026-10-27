/**
 * Read-only movie lookup. Movie rows are created/filled only by the sync cron (MovieIngestService);
 * this port never writes to `movies`. (Token name kept for churn reasons.)
 */
export interface MovieSyncPort {
  /** Id of the movie with this slug in the database, or null when the cron has not ingested it. */
  findIdBySlug(slug: string): Promise<string | null>;
}

export const MOVIE_SYNC_PORT = Symbol('MOVIE_SYNC_PORT');
