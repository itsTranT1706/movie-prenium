const IMAGE_FIELD_NAMES = new Set([
  'posterUrl',
  'backdropUrl',
  'logoUrl',
  'profileUrl',
  'avatar',
  'backdrop',
  'imageUrl',
  'thumbnail',
]);

const IMAGE_ARRAY_FIELD_NAMES = new Set(['backdrops', 'images', 'posters']);

export function getCdnBaseUrl(): string {
  return (process.env.B2_PUBLIC_URL || '').replace(/\/+$/, '');
}

export function isAbsoluteUrl(value: string): boolean {
  return /^(https?:)?\/\//i.test(value);
}

/**
 * Converts an absolute CDN URL to its stored path form (`posters/foo.webp`).
 * Non-CDN URLs (external hosts) and already-relative paths pass through.
 */
export function toStoredImagePath<T extends string | null | undefined>(url: T): T {
  if (!url) return url;
  const base = getCdnBaseUrl();
  if (base && url.startsWith(base)) {
    return url.slice(base.length).replace(/^\/+/, '') as T;
  }
  return url;
}

/**
 * Resolves a stored path back to a full CDN URL. Absolute URLs pass through
 * unchanged (including `//host` protocol-relative ones). This is idempotent.
 */
export function resolveImageUrl<T extends string | null | undefined>(pathOrUrl: T): T {
  if (!pathOrUrl) return pathOrUrl;
  if (isAbsoluteUrl(pathOrUrl)) return pathOrUrl;
  const base = getCdnBaseUrl();
  if (!base) return pathOrUrl;
  return `${base}/${pathOrUrl.replace(/^\/+/, '')}` as T;
}

/**
 * Mutates a response tree in place, resolving every image field that holds a
 * stored path into a full CDN URL. Used by the global HTTP interceptor and by
 * WebSocket broadcast sites (which bypass the HTTP interceptor).
 */
export function resolveImageFieldsInTree(value: unknown, depth = 0, seen = new WeakSet<object>()): void {
  if (value === null || typeof value !== 'object' || depth > 8 || seen.has(value)) {
    return;
  }
  seen.add(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      resolveImageFieldsInTree(item, depth + 1, seen);
    }
    return;
  }

  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (key === 'logoUrl' && typeof val === 'string') {
      // Single choke point for every HTTP/WebSocket response: an invalid logo never leaves the backend.
      (value as Record<string, unknown>)[key] = isLogoPath(val) ? resolveImageUrl(val) : null;
    } else if (typeof val === 'string' && IMAGE_FIELD_NAMES.has(key)) {
      (value as Record<string, unknown>)[key] = resolveImageUrl(val);
    } else if (Array.isArray(val) && IMAGE_ARRAY_FIELD_NAMES.has(key)) {
      (value as Record<string, unknown>)[key] = val.map((item: unknown) =>
        typeof item === 'string' ? resolveImageUrl(item) : item,
      );
    } else if (val !== null && typeof val === 'object') {
      resolveImageFieldsInTree(val, depth + 1, seen);
    }
  }
}

/**
 * Every image the backend owns lives in exactly one folder per kind. The folder is derived from the
 * kind (never defaulted), so an image of one kind cannot end up in another kind's namespace.
 */
export const MANAGED_IMAGE_FOLDERS = {
  poster: 'movies/poster',
  backdrop: 'movies/backdrop',
  logo: 'movies/logo',
} as const;

export type ImageKind = keyof typeof MANAGED_IMAGE_FOLDERS;

/** External hosts allowed to supply a logo directly (everything else must be an owned `movies/logo/` file). */
const EXTERNAL_LOGO_ORIGIN = /^https:\/\/image\.tmdb\.org\//i;

/** Which kind owns [value] (stored path or CDN URL under a managed folder), or null when unmanaged. */
export function managedKindOf(value: string): ImageKind | null {
  const path = value
    .trim()
    .replace(/^https?:\/\/[^/]+\//i, '')
    .replace(/^\/+/, '');
  for (const [kind, folder] of Object.entries(MANAGED_IMAGE_FOLDERS)) {
    if (path.startsWith(`${folder}/`)) return kind as ImageKind;
  }
  return null;
}

/**
 * Whitelist check: can [value] be stored/served as an image of [kind]?
 * - an owned file must be in that kind's own folder (a poster can never be a logo, or vice versa);
 * - a logo that is not an owned file must come from TMDB, the only logo source; anything else is rejected;
 * - posters/backdrops from external providers are accepted as-is.
 */
export function isImageOfKind(kind: ImageKind, value: string | null | undefined): value is string {
  if (!value || !value.trim()) return false;
  const owner = managedKindOf(value);
  if (owner) return owner === kind;
  return kind === 'logo' ? EXTERNAL_LOGO_ORIGIN.test(value.trim()) : true;
}

export const isLogoPath = (v: string | null | undefined): v is string => isImageOfKind('logo', v);

/** Read-side guard: a logo that is not valid becomes "no logo" so clients show the title text. */
export function sanitizeLogoPath<T extends string | null | undefined>(logo: T): T | undefined {
  return isLogoPath(logo) ? logo : undefined;
}

/**
 * Write-side guard for `{poster,backdrop,logo}Url` columns. Returns the stored path to persist, or:
 *  - `undefined` (leave the column untouched) when [value] is missing or not valid for [kind];
 *  - `null` only when the caller explicitly clears it (`null` / empty string).
 * A logo equal to the item's own poster/backdrop is rejected. Never falls back to another image.
 */
export function imageForStorage(
  kind: ImageKind,
  value: string | null | undefined,
  siblings: { posterUrl?: string | null; backdropUrl?: string | null } = {},
): string | null | undefined {
  if (value === null || value === '') return null;
  if (value === undefined || isExternalTmdbImage(value) || !isImageOfKind(kind, value)) return undefined;
  const stored = toStoredImagePath(value.trim());
  const same = (other?: string | null) => !!other && toStoredImagePath(other.trim()) === stored;
  return kind === 'logo' && (same(siblings.posterUrl) || same(siblings.backdropUrl)) ? undefined : stored;
}

// ---------------------------------------------------------------------------------------------------------------------
// The database stores our own image paths only. A link to TMDB's image CDN must never be persisted: producers re-host
// the picture on our storage first, and every write path runs its payload through these helpers.
// ---------------------------------------------------------------------------------------------------------------------

const EXTERNAL_TMDB_IMAGE = /^https?:\/\/image\.tmdb\.org\//i;

/** True for a link to TMDB's image CDN (any size/protocol/case). */
export function isExternalTmdbImage(value: string | null | undefined): boolean {
  return !!value && EXTERNAL_TMDB_IMAGE.test(value.trim());
}

/** A single image value with a TMDB link mapped to undefined (so the column is left untouched). */
export function withoutTmdbLink<T extends string | null | undefined>(value: T): T | undefined {
  return isExternalTmdbImage(value) ? undefined : value;
}

/** An image array without empty entries and without TMDB links. */
export function withoutTmdbLinks(values: readonly string[] | null | undefined): string[] {
  return (values ?? []).filter((v) => !!v && v.trim() !== '' && !isExternalTmdbImage(v));
}

/**
 * Copy of a Prisma write payload with TMDB links removed from the given image fields: a string field that is a TMDB link
 * is dropped (so the column is left untouched), an array field keeps only its non-TMDB entries. Does not mutate the input.
 */
export function dropTmdbImageFields<T extends object>(data: T, fields: readonly (keyof T)[]): T {
  const out: { [K in keyof T]?: unknown } = { ...data };
  for (const f of fields) {
    const v = out[f];
    if (typeof v === 'string' && isExternalTmdbImage(v)) delete out[f];
    else if (Array.isArray(v)) out[f] = withoutTmdbLinks(v as string[]);
  }
  return out as T;
}
