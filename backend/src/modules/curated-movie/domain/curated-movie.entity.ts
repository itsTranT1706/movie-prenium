import { MediaType } from '@prisma/client';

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
  releaseDate?: Date | null;
  duration?: number | null;
  rating?: number | null;
  genres: string[];
  backdrops: string[];
  posters: string[];
  order: number;
  listKey: string;
  ageRating?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCuratedMovieData {
  externalId?: string;
  slug?: string;
  title: string;
  originalTitle?: string;
  mediaType?: MediaType;
  description?: string;
  posterUrl?: string;
  backdropUrl?: string;
  logoUrl?: string;
  trailerUrl?: string;
  releaseDate?: Date;
  duration?: number;
  rating?: number;
  genres?: string[];
  backdrops?: string[];
  posters?: string[];
  order?: number;
  listKey: string;
  isActive?: boolean;
  ageRating?: string;
}

export interface UpdateCuratedMovieData {
  title?: string;
  description?: string;
  posterUrl?: string;
  backdropUrl?: string;
  logoUrl?: string;
  trailerUrl?: string;
  order?: number;
  isActive?: boolean;
  ageRating?: string;
}
