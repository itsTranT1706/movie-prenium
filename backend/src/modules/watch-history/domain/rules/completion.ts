import type { MovieState, Progress } from '../entities/progress.entity';

/** The credits start around here. */
const FINISHED_AT = 0.93;

/**
 * Whether a movie is done and leaves "continue watching". A film is done at its credits. A show only when that was its
 * last episode and no more are coming.
 */
export function isFinished(
  { watchedTime, duration, episodeNumber }: Pick<Progress, 'watchedTime' | 'duration' | 'episodeNumber'>,
  { mediaType, status, latestEpisode }: MovieState,
): boolean {
  if (watchedTime < duration * FINISHED_AT) return false;
  if (mediaType !== 'TV') return true;
  if (!latestEpisode || episodeNumber === null) return false;
  const last = Number(/\d+/.exec(latestEpisode)?.[0] ?? 1);
  const ended = status === 'complete' || /hoàn\s*tất|hoan\s*tat/i.test(latestEpisode);
  return ended && episodeNumber >= last;
}

/** Below this someone was only having a look, which says nothing about their taste. */
const STARTED_AFTER_SEC = 120;

export type Milestone = 'started' | 'finished';

export function milestoneOf(
  progress: Pick<Progress, 'watchedTime' | 'duration' | 'episodeNumber'>,
  movie: MovieState,
): Milestone | null {
  if (isFinished(progress, movie)) return 'finished';
  return progress.watchedTime > STARTED_AFTER_SEC ? 'started' : null;
}
