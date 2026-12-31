import type { CmsRelease } from '../entities/schedule-entry.entity';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);
const whole = (value: unknown): number | null => (Number.isInteger(value) ? (value as number) : null);
const link = (value: unknown): string | null => {
  const url = text(value);
  return url?.startsWith('https://') ? url : null;
};

/** Reads one item of the CMS's schedule; null when it lacks what a release needs. */
export function toCmsRelease(value: unknown): CmsRelease | null {
  if (typeof value !== 'object' || value === null) return null;
  const item = value as Record<string, unknown>;
  const [id, titleKey, title, date, time] = [item.key, item.titleKey, item.title, item.date, item.time].map(text);
  const kind = item.kind === 'episode' || item.kind === 'movie' ? item.kind : null;
  const episode = whole(item.episode);
  if (!id || !titleKey || !title || !kind || !date || !DAY.test(date) || Number.isNaN(Date.parse(date))) return null;
  if (kind === 'episode' && episode === null) return null;
  return {
    id,
    titleKey,
    kind,
    date,
    time: time && TIME.test(time) ? time : null,
    title,
    originalTitle: text(item.originalTitle),
    season: whole(item.season),
    episode,
    lastEpisode: whole(item.lastEpisode) ?? episode,
    episodeName: text(item.episodeName),
    posterUrl: link(item.posterUrl),
    backdropUrl: link(item.backdropUrl),
    genres: Array.isArray(item.genres) ? item.genres.flatMap((genre) => text(genre) ?? []) : [],
    slug: text(item.slug),
    tmdbId: whole(item.tmdbId)?.toString() ?? null,
    mediaType: item.tmdbType === 'tv' ? 'TV' : 'MOVIE',
  };
}
