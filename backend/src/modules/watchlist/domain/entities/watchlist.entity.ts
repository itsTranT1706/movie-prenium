import type { MovieCard } from '@/shared/domain';

export const MAX_WATCHLISTS = 10;
export const MAX_MOVIES_IN_WATCHLIST = 20;

export interface Watchlist {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  coverImage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** A list among others: how much is in it and what its first movies look like. */
export interface WatchlistOverview extends Watchlist {
  movieCount: number;
  previewPosters: string[];
}

export interface WatchlistEntry {
  id: string;
  note: string | null;
  addedAt: Date;
  movie: MovieCard;
}

export type WatchlistChanges = Partial<Pick<Watchlist, 'name' | 'description' | 'isPublic' | 'coverImage'>>;
export type NewWatchlist = WatchlistChanges & Pick<Watchlist, 'userId' | 'name'>;
