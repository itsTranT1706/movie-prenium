export interface MovieSyncPort {
  syncBySlug(slug: string): Promise<string | null>;
}

export const MOVIE_SYNC_PORT = Symbol('MOVIE_SYNC_PORT');
