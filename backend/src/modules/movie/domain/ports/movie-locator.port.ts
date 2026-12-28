export interface LocatedMovie {
  id: string;
  slug: string | null;
  externalId: string | null;
  title: string;
  mediaType: 'MOVIE' | 'TV';
  status: string | null;
}

/** Finds the stored movie a client means. Older clients send our id, a TMDB id, a slug or `slug.tmdb.id`. */
export interface MovieLocatorPort {
  /** The first of [names] that is known wins. Never creates a movie: only the sync pipeline does. */
  find(...names: (string | null | undefined)[]): Promise<LocatedMovie | null>;
}

export const MOVIE_LOCATOR = Symbol('MOVIE_LOCATOR');
