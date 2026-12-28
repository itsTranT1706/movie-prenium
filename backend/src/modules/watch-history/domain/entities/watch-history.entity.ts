import type { MovieCard } from '@/shared/domain';

/** Where somebody is in a movie. History holds one entry per person and movie. */
export interface WatchEntry {
  id: string;
  userId: string;
  movieId: string;
  /** Null for a film. */
  episodeNumber: number | null;
  serverName: string | null;
  serverDisplayName: string | null;
  completed: boolean;
  watchedTime: number;
  duration: number;
  firstWatchedAt: Date;
  lastWatchedAt: Date;
}

export type WatchedEpisode = Pick<WatchEntry, 'userId' | 'movieId' | 'episodeNumber'>;
export type OpenedEpisode = WatchedEpisode & { serverName?: string; serverDisplayName?: string };

export type UnfinishedEntry = Omit<WatchEntry, 'userId' | 'movieId' | 'completed' | 'firstWatchedAt'> & {
  movie: Pick<
    MovieCard,
    'id' | 'externalId' | 'title' | 'posterUrl' | 'backdropUrl' | 'mediaType' | 'slug' | 'isExclusive'
  > & { provider: string };
};

export type HistoryEntry = WatchEntry & {
  movie: MovieCard & { provider: string; status: string | null; viewCount: number; year: number | null };
};

/** Somebody who stopped in the middle of a movie. */
export interface AbandonedMovie {
  userId: string;
  movieId: string;
  title: string;
  slug: string | null;
}
