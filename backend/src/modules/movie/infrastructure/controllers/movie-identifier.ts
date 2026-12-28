/** Pages address a movie as `slug`, as `slug.tmdb.id`, or by its TMDB id alone. */
export function parseIdentifier(identifier: string): { slug: string; tmdbId?: string } {
  const [slug, tmdbId] = identifier.split('.tmdb.');
  return tmdbId && /^\d+$/.test(tmdbId) ? { slug, tmdbId } : { slug };
}
