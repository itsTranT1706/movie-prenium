export interface CuratedMovie {
  id: string;
  externalId?: string | null;
  movieId?: string | null;
  movie?: any | null;
  order: number;
  listKey: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  ageRating?: string | null;
  category?: string | null;
}

export interface CreateCuratedMovieData {
  externalId?: string | null;
  movieId?: string | null;
  order?: number;
  listKey: string;
  isActive?: boolean;
  ageRating?: string | null;
  category?: string | null;
}

export interface UpdateCuratedMovieData {
  order?: number;
  isActive?: boolean;
  ageRating?: string | null;
  category?: string | null;
  externalId?: string | null;
  title?: string;
  originalTitle?: string | null;
  mediaType?: 'MOVIE' | 'TV';
  description?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  trailerUrl?: string | null;
  slug?: string | null;
  releaseDate?: string | Date | null;
  duration?: number | null;
  rating?: number | null;
  genres?: string[];
  quality?: string | null;
  lang?: string | null;
  episodeCurrent?: string | null;
  backdrops?: string[];
  posters?: string[];
}
