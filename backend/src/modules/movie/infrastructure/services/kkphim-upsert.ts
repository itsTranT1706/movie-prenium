interface NamedSlug { name: string; slug?: string }
interface UpsertItem { name: string; slug: string; origin_name?: string; content?: string; category?: NamedSlug[]; country?: NamedSlug[]; type?: string;
  tmdb?: { id?: string | null; vote_average?: number }; year?: number; episode_current?: string; time?: string; quality?: string; lang?: string;
  modified?: { time?: string }; trailer_url?: string; actor?: string[]; director?: string[] }
interface ExistingMovie { description?: string | null; originalTitle?: string | null; genres?: string[]; rating?: number | null; releaseDate?: Date | null;
  externalId?: string | null; posterUrl?: string | null; backdropUrl?: string | null; trailerUrl?: string | null; duration?: number | null;
  castNames?: string[]; directors?: string[]; countries?: string[] }

const has = (v?: string | null) => !!v && v.trim() !== '';
const names = (list?: NamedSlug[]) => (list ?? []).map((c) => c.name?.trim()).filter((n): n is string => !!n);
const slugs = (list?: NamedSlug[]) => (list ?? []).map((c) => c.slug?.trim()).filter((s): s is string => !!s);
const people = (list?: string[]) => (list ?? []).map((n) => n?.trim()).filter((n): n is string => !!n && n.toLowerCase() !== 'đang cập nhật');

/** Minutes from KKPhim's free text ("120 phút", "45 phút/tập", "1 giờ 30 phút"); undefined when it holds no number. */
export function parseDurationMinutes(text?: string | null): number | undefined {
  if (!text) return undefined;
  const hours = text.match(/(\d+)\s*(giờ|h)/i);
  const minutes = text.match(/(\d+)\s*(phút|p\b|min)/i);
  if (hours || minutes) return (hours ? parseInt(hours[1], 10) * 60 : 0) + (minutes ? parseInt(minutes[1], 10) : 0);
  const bare = text.match(/(\d+)/);
  return bare ? parseInt(bare[1], 10) : undefined;
}

/**
 * Data written by the KKPhim sync cron. Fields that other sources enrich (description, rating, release date,
 * TMDB id, images) are written only when KKPhim sends a non-empty value AND the movie does not already have one;
 * title, genres, countries, type and the per-update fields follow KKPhim whenever it sends a non-empty value.
 * A cron run can never erase enriched data.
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
  const genres = names(item.category);
  if (genres.length) { d.genres = genres; d.genreSlugs = slugs(item.category); }
  else if (!existing) { d.genres = []; d.genreSlugs = []; }
  const countries = names(item.country);
  if (countries.length) { d.countries = countries; d.countrySlugs = slugs(item.country); }
  else if (!existing) { d.countries = []; d.countrySlugs = []; }
  if (has(item.type)) d.kkType = item.type;
  const cast = people(item.actor);
  if (cast.length) d.castNames = cast;
  const directors = people(item.director);
  if (directors.length) d.directors = directors;
  if (has(item.trailer_url)) d.trailerUrl = item.trailer_url;
  const duration = parseDurationMinutes(item.time);
  if (duration && existing?.duration == null) d.duration = duration;
  const rating = item.tmdb?.vote_average;
  if (rating && rating > 0 && existing?.rating == null) d.rating = rating;
  if (item.year && item.year > 0) {
    d.year = item.year;
    if (existing?.releaseDate == null) d.releaseDate = new Date(item.year, 0, 1);
  }
  if (item.tmdb?.id && !has(existing?.externalId)) d.externalId = String(item.tmdb.id);
  if (ctx.posterUrl && !existing?.posterUrl?.startsWith('movies/poster/')) d.posterUrl = ctx.posterUrl;
  if (ctx.backdropUrl && !existing?.backdropUrl?.startsWith('movies/backdrop/')) d.backdropUrl = ctx.backdropUrl;
  return d;
}

/** What TMDB (and our own image/cast re-hosting) adds on top of the KKPhim record. Absent keys leave the column alone. */
export interface Enrichment {
  rating?: number; originalTitle?: string; imdbId?: string; originalLanguage?: string; trailerUrl?: string;
  logoUrl?: string; posterUrl?: string; backdropUrl?: string; castDetails?: unknown[];
}

/** TMDB's rating wins over KKPhim's (it is the one the detail page always showed); everything else fills only when empty. */
export function buildEnrichmentData(existing: ExistingMovie & { imdbId?: string | null; originalLanguage?: string | null } | null,
  e: Enrichment): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  if (e.rating && e.rating > 0) d.rating = e.rating;
  if (has(e.originalTitle) && !has(existing?.originalTitle)) d.originalTitle = e.originalTitle;
  if (has(e.imdbId) && !has(existing?.imdbId)) d.imdbId = e.imdbId;
  if (has(e.originalLanguage) && !has(existing?.originalLanguage)) d.originalLanguage = e.originalLanguage;
  if (has(e.trailerUrl) && !has(existing?.trailerUrl)) d.trailerUrl = e.trailerUrl;
  if (has(e.logoUrl)) d.logoUrl = e.logoUrl;
  if (has(e.posterUrl)) d.posterUrl = e.posterUrl;
  if (has(e.backdropUrl)) d.backdropUrl = e.backdropUrl;
  if (e.castDetails?.length) d.castDetails = e.castDetails;
  return d;
}
