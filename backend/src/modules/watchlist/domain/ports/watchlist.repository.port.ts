import type {
  NewWatchlist,
  Watchlist,
  WatchlistChanges,
  WatchlistEntry,
  WatchlistOverview,
} from '../entities/watchlist.entity';

/** Counts and entries leave out movies users may not open. */
export interface WatchlistRepositoryPort {
  findByUser(userId: string, page: number, limit: number): Promise<{ lists: WatchlistOverview[]; total: number }>;
  findById(id: string): Promise<Watchlist | null>;
  countByUser(userId: string): Promise<number>;
  isOwner(userId: string, id: string): Promise<boolean>;
  create(list: NewWatchlist): Promise<Watchlist>;
  update(id: string, changes: WatchlistChanges): Promise<Watchlist>;
  /** False when [userId] has no such list. */
  delete(userId: string, id: string): Promise<boolean>;

  findEntries(id: string, page: number, limit: number): Promise<{ entries: WatchlistEntry[]; total: number }>;
  countMovies(id: string): Promise<number>;
  /** False when the list already had the movie. */
  addMovie(id: string, movieId: string, note?: string): Promise<boolean>;
  /** False when the list did not have the movie. */
  removeMovie(id: string, movieId: string): Promise<boolean>;
  /** Ids of the user's lists that hold a movie. */
  findIdsContaining(userId: string, movieId: string): Promise<string[]>;
}

export const WATCHLIST_REPOSITORY = Symbol('WATCHLIST_REPOSITORY');
