export type ReleaseKind = 'episode' | 'movie';

/** Something that comes out on one day: a movie, or one or more episodes of a show. */
export interface Release {
  id: string;
  /** The movie or show it belongs to: what people ask to be reminded of. */
  titleKey: string;
  kind: ReleaseKind;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM in Vietnam. Null when only the day is known. */
  time: string | null;
  title: string;
  originalTitle: string | null;
  season: number | null;
  episode: number | null;
  /** Differs from `episode` when several come out together. */
  lastEpisode: number | null;
  episodeName: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  genres: string[];
}

/** A release with what the CMS says to find its movie in the catalog. */
export interface CmsRelease extends Release {
  slug: string | null;
  tmdbId: string | null;
  mediaType: 'MOVIE' | 'TV';
}

export interface MovieOfRelease {
  id: string;
  slug: string | null;
  externalId: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  isExclusive: boolean;
}

/** As one user sees it. */
export interface ScheduledRelease extends Release {
  /** Null while the catalog does not have the movie. */
  movie: (MovieOfRelease & { isFavorite: boolean }) | null;
  isReminded: boolean;
  /** Reminded, a favourite, or a show they are in the middle of. */
  isFollowed: boolean;
}

/** A release that is out now, and who asked to be told. */
export interface DueRelease extends Release {
  movie: Pick<MovieOfRelease, 'id' | 'slug'> | null;
  userIds: string[];
}
