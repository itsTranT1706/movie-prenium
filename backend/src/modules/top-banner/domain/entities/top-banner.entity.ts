import type { MovieCard } from '@/shared/domain';

/** A large picture at the top of the home page, usually of a movie in the catalog. */
export interface TopBanner {
  id: string;
  externalId: string | null;
  slug: string | null;
  movieId: string | null;
  movie?: MovieCard;
  title: string;
  originalTitle: string | null;
  mediaType: 'MOVIE' | 'TV';
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  trailerUrl: string | null;
  releaseDate: Date | null;
  duration: number | null;
  rating: number | null;
  genres: string[];
  episodeCurrent: string | null;
  quality: string | null;
  lang: string | null;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type TopBannerChanges = Partial<Omit<TopBanner, 'id' | 'movie' | 'createdAt' | 'updatedAt'>>;
export type NewTopBanner = TopBannerChanges & Pick<TopBanner, 'title'>;
