interface UpsertItem { name: string; slug: string; origin_name?: string; content?: string; category?: { name: string }[]; tmdb?: { id?: string | null; vote_average?: number };
  year?: number; episode_current?: string; time?: string; quality?: string; lang?: string; modified?: { time?: string } }
interface ExistingMovie { description?: string | null; originalTitle?: string | null; genres?: string[]; rating?: number | null; releaseDate?: Date | null;
  externalId?: string | null; posterUrl?: string | null; backdropUrl?: string | null }

const has = (v?: string | null) => !!v && v.trim() !== '';

/**
 * Data written by the KKPhim list/sync job. Fields that other sources enrich (description, rating, release date,
 * TMDB id, images) are written only when KKPhim sends a non-empty value AND the movie does not already have one;
 * title and genres follow KKPhim whenever it sends a non-empty value. A cron run can never erase enriched data.
 */
export function buildUpsertData(item: UpsertItem, existing: ExistingMovie | null,
  ctx: { posterUrl: string | null; backdropUrl: string | null; mediaType: 'MOVIE' | 'TV'; isComplete: boolean }): Record<string, unknown> {
  const modifiedTime = new Date(item.modified?.time || Date.now());
  const d: Record<string, unknown> = {
    slug: item.slug, provider: 'kkphim', title: item.name, mediaType: ctx.mediaType, status: ctx.isComplete ? 'complete' : 'ongoing',
    episodeCurrent: item.episode_current || null, time: item.time || null, quality: item.quality || null, lang: item.lang || null,
    updatedAt: modifiedTime, modifiedAt: modifiedTime,
  };
  if (has(item.content) && !has(existing?.description)) d.description = item.content!.trim();
  // KKPhim stays authoritative for its own title and categories: a non-empty value always wins, an empty one never erases.
  if (has(item.origin_name)) d.originalTitle = item.origin_name;
  const genres = (item.category ?? []).map((c) => c.name).filter(Boolean);
  if (genres.length) d.genres = genres;
  else if (!existing) d.genres = [];
  const rating = item.tmdb?.vote_average;
  if (rating && rating > 0 && existing?.rating == null) d.rating = rating;
  if (item.year && item.year > 0 && existing?.releaseDate == null) d.releaseDate = new Date(item.year, 0, 1);
  if (item.tmdb?.id && !has(existing?.externalId)) d.externalId = String(item.tmdb.id);
  if (ctx.posterUrl && !existing?.posterUrl?.startsWith('movies/poster/')) d.posterUrl = ctx.posterUrl;
  if (ctx.backdropUrl && !existing?.backdropUrl?.startsWith('movies/backdrop/')) d.backdropUrl = ctx.backdropUrl;
  return d;
}
