export interface Collection {
  id: string;
  tmdbId: string | null;
  name: string;
  slug: string;
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NewCollection = Pick<Collection, 'name' | 'slug'> &
  Partial<{ tmdbId: string; description: string; posterUrl: string; backdropUrl: string }>;

/** A movie of a collection, as its page shows it. */
export interface CollectedMovie {
  id: string;
  title: string;
  originalTitle: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  backdrops: string[];
  slug: string | null;
  releaseDate: Date | null;
  quality: string | null;
  provider: string;
  rating: number | null;
  lang: string | null;
  episodeCurrent: string | null;
  externalId: string | null;
  order: number;
}

export type CollectionWithMovies = Collection & { movies: CollectedMovie[] };

/** What decides where a movie belongs. */
export interface MovieToFile {
  id: string;
  externalId: string | null;
  title: string;
  originalTitle: string | null;
  mediaType: 'MOVIE' | 'TV';
  posterUrl: string | null;
  backdropUrl: string | null;
  description: string | null;
  releaseDate: Date | null;
}

/** Films that belong together, as TMDB has them. */
export interface FilmSeries {
  tmdbId: string;
  name: string;
  overview: string | null;
  posterUrl: string | undefined;
  backdropUrl: string | undefined;
  parts: { tmdbId: string; originalTitle: string | null; year: number | null }[];
}
