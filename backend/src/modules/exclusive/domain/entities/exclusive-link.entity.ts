/** A catalog movie as the admin page shows it next to a CMS movie. */
export interface MovieRef {
  id: string;
  slug: string | null;
  title: string;
  originalTitle: string | null;
  posterUrl: string | null;
  year: number | null;
  externalId: string | null;
  /** Only our CMS has this movie, so the CMS decides its details. */
  exclusiveOnly: boolean;
}

/** Ties a movie of our CMS to one of the catalog. */
export interface ExclusiveLink {
  id: string;
  cmsMovieId: string;
  movieId: string;
  isActive: boolean;
  linkedBy: string | null;
  createdAt: Date;
  movie: MovieRef;
}
