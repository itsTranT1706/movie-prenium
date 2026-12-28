import type { MovieCard } from '@/shared/domain';

/** A movie an editor put in a row of the home page. */
export interface CuratedMovie {
  id: string;
  listKey: string;
  externalId: string | null;
  movieId: string | null;
  order: number;
  isActive: boolean;
  ageRating: string | null;
  category: string | null;
  createdAt: Date;
  updatedAt: Date;
  /** Missing when the entry was made before its movie was in the catalog. */
  movie?: MovieCard & { backdrops: string[]; posters: string[] };
}

export interface NewCuratedMovie {
  listKey: string;
  externalId?: string;
  movieId?: string;
  order?: number;
  isActive?: boolean;
  ageRating?: string;
  category?: string;
}

export type CuratedMovieChanges = Partial<
  Pick<CuratedMovie, 'order' | 'isActive' | 'ageRating' | 'category' | 'externalId'>
>;

/** What an editor may change about the movie behind an entry. */
export type MovieChanges = Partial<
  Pick<
    MovieCard,
    | 'slug'
    | 'title'
    | 'originalTitle'
    | 'mediaType'
    | 'description'
    | 'posterUrl'
    | 'backdropUrl'
    | 'logoUrl'
    | 'trailerUrl'
    | 'releaseDate'
    | 'duration'
    | 'rating'
    | 'genres'
    | 'quality'
    | 'lang'
    | 'episodeCurrent'
  >
> & { backdrops?: string[]; posters?: string[] };
