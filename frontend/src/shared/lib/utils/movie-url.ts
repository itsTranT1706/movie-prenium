/**
 * Movie URL Utilities
 *
 * URL format for watch/detail pages — see document-business/url_convention.md for full rules.
 *
 * - Source is TMDB (numeric externalId) → "slug.tmdb.{base36(externalId)}"
 *   e.g. "avengers-endgame.tmdb.2n9c"
 * - Source is Ophim/KKPhim (non-numeric externalId = slug) → "slug"
 * - No slug → null (watch link should be disabled)
 */

/**
 * Slugify: Convert a movie title to a URL-safe slug.
 * Handles Vietnamese diacritics, spaces, and special characters.
 * Used as a fallback when a movie's slug field is missing.
 */
export function slugify(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
        .replace(/[đĐ]/g, 'd')           // Handle Vietnamese đ
        .replace(/[^a-z0-9\s-]/g, '')    // Remove non-alphanumeric
        .trim()
        .replace(/[\s_]+/g, '-')         // Replace spaces/underscores with hyphens
        .replace(/-+/g, '-')             // Collapse multiple hyphens
        .replace(/^-+|-+$/g, '');        // Trim leading/trailing hyphens
}

/**
 * FNV-1a 32-bit hash encoded as base36 (synchronous, no async needed).
 * Returns a short ~6-character alphanumeric string safe for use in URLs.
 */
export function fnv1aHash(str: string): string {
    let hash = 0x811c9dc5; // FNV offset basis
    for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        // Multiply by FNV prime (mod 2^32)
        hash = (hash * 0x01000193) >>> 0;
    }
    return hash.toString(36).padStart(6, '0').slice(0, 6);
}

/**
 * Returns the URL identifier for the watch page.
 *
 * Format: "slug.hash" when externalId is numeric, or "slug" when non-numeric.
 * Returns null if movie has no slug (watch link should be disabled).
 */
export function getWatchUrlId(movie: {
    slug?: string | null;
    title?: string | null;
    externalId?: string | null;
    provider?: string | null;
    id: string;
}): string | null {
    const { slug, title, externalId } = movie;

    // Generate a slug from title if none is available
    const effectiveSlug = slug || (title ? slugify(title) : null);

    if (!effectiveSlug) return null;

    // If externalId is a real numeric TMDB ID, append .tmdb.{base36} suffix
    if (externalId && /^\d+$/.test(externalId)) {
        return `${effectiveSlug}.tmdb.${Number(externalId).toString(36)}`;
    }

    // externalId is non-numeric (KKPhim slug) → just use the slug
    return effectiveSlug;
}

/**
 * Parses a watch URL id → returns the slug portion to use for backend lookup.
 *
 * "nguoi-la-truyen.tmdb.2n9c" → "nguoi-la-truyen"
 * "nguoi-la-truyen"           → "nguoi-la-truyen"
 */
export function parseWatchUrlId(urlId: string): string {
    // If it's a TMDB URL with the flag, return it as is (let the backend handle it)
    if (urlId.includes('.tmdb.')) {
        return urlId;
    }

    // Only strip trailing suffix if it looks like a legacy short hash (≤6 alphanumeric chars)
    // This avoids accidentally stripping parts of slugs like "movie-name.2024"
    const dotIndex = urlId.lastIndexOf('.');
    if (dotIndex === -1) return urlId;

    const suffix = urlId.slice(dotIndex + 1);
    if (/^[a-z0-9]{1,6}$/i.test(suffix) && !/^\d{4}$/.test(suffix)) {
        // Looks like a hash (not a 4-digit year like 2024), strip it
        return urlId.slice(0, dotIndex);
    }

    // Otherwise return as-is (slug with dot is valid, e.g. "movie.2024")
    return urlId;
}

/**
 * Returns true if the given URL id string is a bare numeric TMDB ID.
 * Used by watch/[id]/page.tsx to gate-keep invalid URLs.
 */
export function isNumericId(id: string): boolean {
    return /^\d+$/.test(id);
}
