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
export function toStoredImagePath<T extends string | null | undefined>(
  url: T,
): T {
  if (!url) return url;
  const base = getCdnBaseUrl();
  if (base && url.startsWith(base)) {
    return (url.slice(base.length).replace(/^\/+/, '') as T);
  }
  return url;
}

/**
 * Resolves a stored path back to a full CDN URL. Absolute URLs pass through
 * unchanged (including `//host` protocol-relative ones). This is idempotent.
 */
export function resolveImageUrl<T extends string | null | undefined>(
  pathOrUrl: T,
): T {
  if (!pathOrUrl) return pathOrUrl;
  if (isAbsoluteUrl(pathOrUrl)) return pathOrUrl;
  const base = getCdnBaseUrl();
  if (!base) return pathOrUrl;
  return (`${base}/${pathOrUrl.replace(/^\/+/, '')}` as T);
}

/**
 * Mutates a response tree in place, resolving every image field that holds a
 * stored path into a full CDN URL. Used by the global HTTP interceptor and by
 * WebSocket broadcast sites (which bypass the HTTP interceptor).
 */
export function resolveImageFieldsInTree(
  value: unknown,
  depth = 0,
  seen = new WeakSet<object>(),
): void {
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
    if (typeof val === 'string' && IMAGE_FIELD_NAMES.has(key)) {
      (value as Record<string, unknown>)[key] = resolveImageUrl(val);
    } else if (Array.isArray(val) && IMAGE_ARRAY_FIELD_NAMES.has(key)) {
      (value as Record<string, unknown>)[key] = val.map((item) =>
        typeof item === 'string' ? resolveImageUrl(item) : item,
      );
    } else if (val !== null && typeof val === 'object') {
      resolveImageFieldsInTree(val, depth + 1, seen);
    }
  }
}

/**
 * A logo stored under the poster folder is leftover from a bug that returned the poster as the logo.
 * Treat it as "no logo" so clients fall back to the title text instead of showing a poster.
 */
export function sanitizeLogoPath<T extends string | null | undefined>(logo: T): T | undefined {
  if (!logo) return undefined;
  return logo.replace(/^\/+/, '').startsWith('movies/poster/') ? undefined : logo;
}
