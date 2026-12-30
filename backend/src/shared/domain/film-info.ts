/** What an editor collected in our CMS about a movie we host. Only what is known is present. */
export interface FilmInfo {
  /** As the board writes it: "T16", "PG-13", "TV-MA". */
  ageRating?: string;
  imdbRating?: number;
  imdbVotes?: number;
  /** Percent. */
  rottenTomatoes?: number;
  /** Out of 100. */
  metacritic?: number;
  awards?: string;
  tagline?: string;
  studios?: Studio[];
  /** Labels of the sound tracks: "Tiếng Việt (Thuyết minh)". */
  audio?: string[];
  /** The best a viewer can get: 2160 lines are "4K", 1080 "FHD", 720 "HD". */
  quality?: string;
}

// A type, not an interface: only a type fits the JSON column.
export type Studio = {
  name: string;
  /** File name at image.tmdb.org. */
  logoPath?: string;
};

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined;
const within = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && value >= min && value <= max ? value : undefined;

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value.slice(0, 10) : []);
const QUALITIES = ['4K', '2K', 'FHD', 'HD', 'SD'];
const LOGO = /^\/\w+\.(png|svg|jpg)$/;

/** Reads it from another system or from storage: anything that is not as expected is left out. Null when nothing is left. */
export function toFilmInfo(raw: unknown): FilmInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const from = raw as Record<string, unknown>;
  const studios = list(from.studios).flatMap((studio): Studio[] => {
    const { name, logoPath } = (studio ?? {}) as Record<string, unknown>;
    const known = text(name, 100);
    if (!known) return [];
    return [typeof logoPath === 'string' && LOGO.test(logoPath) ? { name: known, logoPath } : { name: known }];
  });
  const audio = list(from.audio).flatMap((label) => text(label, 60) ?? []);
  const info: FilmInfo = {
    ageRating: text(from.ageRating, 12),
    imdbRating: within(from.imdbRating, 0.1, 10),
    imdbVotes: within(from.imdbVotes, 1, Number.MAX_SAFE_INTEGER),
    rottenTomatoes: within(from.rottenTomatoes, 0, 100),
    metacritic: within(from.metacritic, 0, 100),
    awards: text(from.awards, 300),
    tagline: text(from.tagline, 300),
    studios: studios.length ? studios : undefined,
    audio: audio.length ? audio : undefined,
    quality: QUALITIES.find((quality) => quality === from.quality),
  };
  const known = Object.entries(info).filter(([, value]) => value !== undefined);
  return known.length ? Object.fromEntries(known) : null;
}
