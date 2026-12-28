import type { WatchedEpisode } from './watch-history.entity';

/** A playback position a player reported. */
export interface Progress extends WatchedEpisode {
  watchedTime: number;
  duration: number;
  serverName: string | null;
  serverDisplayName: string | null;
  lastWatchedAt: string;
}

/** What decides whether a movie is over. */
export interface MovieState {
  mediaType: 'MOVIE' | 'TV';
  status: string | null;
  /** The newest episode of a show as the sync stored it, e.g. "Tập 12" or "Hoàn Tất (24/24)". */
  latestEpisode: string | null;
}

/** History holds one entry per person and movie: of several episodes watched within a minute the last one counts. */
export function newestPerMovie(items: Progress[]): Progress[] {
  const newest = new Map<string, Progress>();
  for (const item of items) {
    const key = `${item.userId}:${item.movieId}`;
    const known = newest.get(key);
    if (!known || known.lastWatchedAt < item.lastWatchedAt) newest.set(key, item);
  }
  return [...newest.values()];
}
