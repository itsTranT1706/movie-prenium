export type MediaType = 'MOVIE' | 'TV';

export interface CuratedMovie {
  id: string;
  externalId?: string | null;
  slug?: string | null;
  title: string;
  originalTitle?: string | null;
  mediaType: MediaType;
  description?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  trailerUrl?: string | null;
  releaseDate?: string | null;
  duration?: number | null;
  rating?: number | null;
  genres: string[];
  episodeCurrent?: string | null;
  quality?: string | null;
  lang?: string | null;
  backdrops: string[];
  posters: string[];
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
  slug?: string | null;
  title: string;
  originalTitle?: string | null;
  mediaType?: MediaType;
  description?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  trailerUrl?: string | null;
  releaseDate?: string | null;
  duration?: number | null;
  rating?: number | null;
  genres?: string[];
  episodeCurrent?: string | null;
  quality?: string | null;
  lang?: string | null;
  backdrops?: string[];
  posters?: string[];
  order?: number;
  listKey: string;
  isActive?: boolean;
  ageRating?: string | null;
  category?: string | null;
}

export interface UpdateCuratedMovieData {
  externalId?: string | null;
  slug?: string | null;
  title?: string;
  originalTitle?: string | null;
  mediaType?: MediaType;
  description?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  trailerUrl?: string | null;
  order?: number;
  isActive?: boolean;
  ageRating?: string | null;
  episodeCurrent?: string | null;
  quality?: string | null;
  lang?: string | null;
  category?: string | null;
  duration?: number | null;
  rating?: number | null;
  releaseDate?: string | null;
  genres?: string[];
}
