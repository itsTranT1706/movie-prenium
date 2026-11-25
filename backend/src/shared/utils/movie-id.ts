/** Matches a canonical UUID (any version), case-insensitive. */
export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True when `id` is an internal movie UUID. */
export function isUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

/**
 * True when `id` looks like a movie slug: neither an internal UUID nor a
 * numeric TMDB id.
 */
export function isMovieSlug(id: string): boolean {
  if (isUuid(id)) return false;
  if (/^\d+$/.test(id)) return false;
  return true;
}
