import type { MovieState, Progress } from '../entities/progress.entity';
import type {
  AbandonedMovie,
  HistoryEntry,
  OpenedEpisode,
  UnfinishedEntry,
  WatchEntry,
} from '../entities/watch-history.entity';

export interface WatchHistoryRepositoryPort {
  /** The episode a user had open last. Undefined when the movie is not in their history. */
  findEpisode(userId: string, movieId: string): Promise<number | null | undefined>;
  /** Puts the movie on top of the history, unfinished. */
  open(episode: OpenedEpisode): Promise<WatchEntry>;
  /** Unfinished movies the user may open, newest first. */
  findUnfinished(userId: string, limit: number): Promise<UnfinishedEntry[]>;
  findByUser(userId: string, limit: number, offset: number): Promise<HistoryEntry[]>;
  /** The stored episodes of a movie, or only [episodeNumber] if it is one of them. */
  findEpisodes(userId: string, movieId: string, episodeNumber?: number): Promise<(number | null)[]>;
  /** Without an episode the whole movie. */
  delete(userId: string, movieId: string, episodeNumber?: number): Promise<void>;

  /** Unknown movies are missing from the answer. */
  findMovieStates(movieIds: string[]): Promise<Map<string, MovieState>>;
  /** Stores many positions in one statement. Those of an account or movie deleted meanwhile are left out. */
  saveProgress(items: (Progress & { completed: boolean })[]): Promise<void>;

  /** Movies left unfinished with the last look between those times, without those reminded of since [from]. */
  findAbandoned(from: Date, to: Date): Promise<AbandonedMovie[]>;
}

export const WATCH_HISTORY_REPOSITORY = Symbol('WATCH_HISTORY_REPOSITORY');
