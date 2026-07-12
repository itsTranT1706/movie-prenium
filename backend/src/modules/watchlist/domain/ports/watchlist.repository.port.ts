import { RepositoryPort } from '@/shared/ports';
import { Watchlist } from '../entities/watchlist.entity';

export interface WatchlistRepositoryPort extends RepositoryPort<
  Watchlist,
  string
> {
  findByUserId(
    userId: string,
    skip?: number,
    take?: number,
  ): Promise<Watchlist[]>;
  countByUserId(userId: string): Promise<number>;
  findByIdAndUser(id: string, userId: string): Promise<Watchlist | null>;
  findPublicById(id: string): Promise<Watchlist | null>;

  // Movie operations
  addMovie(watchlistId: string, movieId: string, note?: string): Promise<void>;
  removeMovie(watchlistId: string, movieId: string): Promise<void>;
  isMovieInWatchlist(watchlistId: string, movieId: string): Promise<boolean>;
  countMoviesInWatchlist(watchlistId: string): Promise<number>;
  getMoviesInWatchlist(
    watchlistId: string,
    skip?: number,
    take?: number,
  ): Promise<any[]>;

  // Find ids of watchlists owned by user that contain a specific movie
  findWatchlistsContainingMovie(
    userId: string,
    movieId: string,
  ): Promise<string[]>;
}

export const WATCHLIST_REPOSITORY = Symbol('WATCHLIST_REPOSITORY');
