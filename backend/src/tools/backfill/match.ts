import { normalizeTitle } from './text';

export interface KkRef {
  type: 'tv' | 'movie' | null;
  tmdbId: string | null;
  imdbId: string | null;
  originName: string;
  year: number;
  actors: string[];
}
export interface TmdbRef {
  id: number;
  type: 'movie' | 'tv';
  titles: string[];
  year: number;
  seasonYears: number[];
  imdbId: string | null;
}
export interface TmdbSearchHit {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
}

const titleMatches = (originName: string, titles: string[]) => {
  const o = normalizeTitle(originName.replace(/\(\s*(season|phan|phần)[^)]*\)/gi, ''));
  if (!o) return false;
  return titles.map(normalizeTitle).some((t) => t && (t === o || t.includes(o) || o.includes(t)));
};

export function verifySameTitle(kk: KkRef, t: TmdbRef): boolean {
  if (kk.type && kk.type !== t.type) return false;
  if (kk.imdbId && t.imdbId) return kk.imdbId === t.imdbId;
  const titleOk = titleMatches(kk.originName, t.titles);
  // Type unknown: movie and tv ids collide numerically, so a year match alone proves nothing.
  if (!kk.type) return titleOk;
  const years = [t.year, ...t.seasonYears].filter(Boolean);
  const yearOk = kk.year > 0 && years.some((y) => Math.abs(y - kk.year) <= 1);
  return yearOk || titleOk;
}

const yearOf = (h: TmdbSearchHit) => +(h.release_date || h.first_air_date || '0').slice(0, 4);

export function selectByName(originName: string, year: number, type: 'movie' | 'tv', hits: TmdbSearchHit[]) {
  const q = normalizeTitle(originName);
  const ids = hits
    .filter(
      (h) => q !== '' && [h.title, h.name, h.original_title, h.original_name].some((n) => normalizeTitle(n) === q),
    )
    .filter((h) => !year || Math.abs(yearOf(h) - year) <= 1 || (type === 'tv' && yearOf(h) > 0 && yearOf(h) <= year))
    .map((h) => h.id);
  return {
    status: ids.length === 1 ? 'unique' : ids.length === 0 ? 'none' : 'ambiguous',
    ids,
  };
}

export function castOverlap(kkActors: string[], tmdbCast: string[]): number {
  const set = new Set(tmdbCast.map(normalizeTitle).filter(Boolean));
  return new Set(kkActors.map(normalizeTitle).filter((n) => n && set.has(n))).size;
}
