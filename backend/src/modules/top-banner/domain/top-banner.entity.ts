export type MediaType = 'MOVIE' | 'TV';

export interface TopBanner {
  id: string;
  externalId?: string | null;
  slug?: string | null;
  movieId?: string | null;
  movie?: any | null;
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
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
