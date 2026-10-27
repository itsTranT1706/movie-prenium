/** A genre or country: the display name and the slug the site filters by. */
export interface Taxon {
  name: string;
  slug: string;
}

/** One cast entry as the detail page shows it. `profileUrl` is our own storage path, never an external link. */
export interface CastMember {
  /** TMDB person id */
  id: number;
  name: string;
  originalName: string;
  character: string;
  profileUrl: string | null;
  order: number;
  /** Latin display name used to create the actor profile; null when none could be resolved (the member is shown, no profile is made). */
  actorName?: string | null;
}

/**
 * The one canonical shape of a movie, independent of where it comes from (KKPhim, TMDB) and where it is stored
 * (PostgreSQL today, Directus later). Sources are normalised INTO it, stores persist it, readers get it back.
 * Images are storage paths (e.g. `movies/poster/<slug>.webp`), never external links.
 */
export interface MovieRecord {
  /** Assigned by the store on first save. */
  id?: string;
  /** KKPhim slug: the natural key of a movie. */
  slug: string;
  tmdbId?: string;
  imdbId?: string;
  title: string;
  originalTitle?: string;
  mediaType: 'movie' | 'tv';
  /** KKPhim list type: single | series | hoathinh | tvshows */
  kind?: string;
  description?: string;
  year?: number;
  releaseDate?: Date;
  /** Minutes */
  duration?: number;
  rating?: number;
  posterUrl?: string;
  backdropUrl?: string;
  logoUrl?: string;
  trailerUrl?: string;
  backdrops: string[];
  posters: string[];
  genres: Taxon[];
  countries: Taxon[];
  castNames: string[];
  directors: string[];
  cast: CastMember[];
  quality?: string;
  lang?: string;
  episodeCurrent?: string;
  status?: 'complete' | 'ongoing';
  originalLanguage?: string;
  provider: string;
  /** When KKPhim last changed the movie. */
  modifiedAt?: Date;
  /** Set once the full ingest completed; null/undefined = only a stub from the list, to be completed later. */
  syncedAt?: Date | null;
}
