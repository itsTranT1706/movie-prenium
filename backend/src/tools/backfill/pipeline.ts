import { ImageStore, galleryKeyFor, keyFor } from './images';
import { KkphimClient, TmdbClient, TmdbFull } from './clients';
import { activeGaps, computeGaps, MovieRow } from './gaps';
import { castOverlap, KkRef, selectByName, TmdbRef, verifySameTitle } from './match';
import { pickBestLogo } from './logo';
import { buildPatch, Patch, Stored } from './merge';

export interface Deps {
  kk: Pick<KkphimClient, 'detail'>;
  tmdb: Pick<TmdbClient, 'details' | 'search' | 'findByImdb'>;
  images: Pick<ImageStore, 'upload'>;
  opts: { phases: Set<1 | 2 | 3>; backdrops: number; posters: number };
}
export type Via = 'row' | 'kkphim' | 'imdb' | 'name-search';
export interface Outcome {
  patch: Patch;
  via?: Via;
  tmdbId?: string;
  skipped?: 'kkphim-404' | 'no-match' | 'ambiguous' | 'verify-failed' | 'no-gaps';
  credits?: TmdbFull['credits'];
  companies?: TmdbFull['production_companies'];
}

export const tmdbImageUrl = (path: string, size: string) => `https://image.tmdb.org/t/p/${size}${path}`;

const toRef = (t: TmdbFull, type: 'movie' | 'tv'): TmdbRef => ({
  id: t.id,
  type,
  titles: [t.title, t.name, t.original_title, t.original_name].filter(Boolean) as string[],
  year: +(t.release_date || t.first_air_date || '0').slice(0, 4),
  seasonYears: (t.seasons ?? []).map((s) => +(s.air_date ?? '0').slice(0, 4)).filter(Boolean),
  imdbId: t.external_ids?.imdb_id ?? null,
});

export async function processMovie(row: MovieRow, deps: Deps): Promise<Outcome> {
  const { phases } = deps.opts;
  const only = activeGaps(phases, deps.opts);
  if (computeGaps(row, only).length === 0 && !(phases.has(3) && row.needsCredits))
    return { patch: {}, skipped: 'no-gaps' };

  const kk = (await deps.kk.detail(row.slug))?.movie;
  if (!kk && !row.externalId && !phases.has(2)) return { patch: {}, skipped: 'kkphim-404' };

  // Phase 1: KKPhim-only fields.
  const base = buildPatch(row, { kk, only });
  if (!phases.has(2) && !phases.has(3)) return { patch: base };

  // Phase 2/3: resolve + verify the TMDB id.
  const rowType: 'movie' | 'tv' = row.mediaType === 'TV' ? 'tv' : 'movie';
  const kkType: 'movie' | 'tv' = kk?.tmdb?.type ?? rowType;
  const kkRef: KkRef = {
    type: kk?.tmdb?.type ?? null,
    tmdbId: kk?.tmdb?.id ?? null,
    imdbId: kk?.imdb?.id ?? null,
    originName: kk?.origin_name || row.originalTitle || '', // never the Vietnamese title: TMDB search is by original name only
    year: kk?.year ?? (row.releaseDate ? row.releaseDate.getUTCFullYear() : 0),
    actors: kk?.actor ?? [],
  };

  // The stored externalId was saved against the row's media type; KKPhim's own id uses KKPhim's type.
  const candidates: { id: string; type: 'movie' | 'tv'; via: Via }[] = [];
  if (row.externalId) candidates.push({ id: row.externalId, type: rowType, via: 'row' });
  else if (kkRef.tmdbId) candidates.push({ id: kkRef.tmdbId, type: kkType, via: 'kkphim' });
  else if (kkRef.imdbId) {
    const f = await deps.tmdb.findByImdb(kkRef.imdbId);
    if (f) candidates.push({ id: String(f.id), type: f.type, via: 'imdb' });
  }

  let chosen: { t: TmdbFull; type: 'movie' | 'tv'; via: Via } | null = null;
  let verifyFailed = false;
  for (const c of candidates) {
    const t = await deps.tmdb.details(c.type, c.id);
    if (t && verifySameTitle(kkRef, toRef(t, c.type))) {
      chosen = { t, type: c.type, via: c.via };
      break;
    }
    verifyFailed = true;
  }

  if (!chosen && candidates.length === 0 && kkRef.originName) {
    const hits = await deps.tmdb.search(kkType, kkRef.originName);
    const sel = selectByName(kkRef.originName, kkRef.year, kkType, hits);
    if (sel.status === 'none') return { patch: base, skipped: 'no-match' };
    let pickId: number | null = sel.status === 'unique' ? sel.ids[0] : null;
    if (sel.status === 'ambiguous') {
      const scored: { id: number; n: number }[] = [];
      for (const id of sel.ids.slice(0, 5)) {
        const t = await deps.tmdb.details(kkType, id);
        if (t)
          scored.push({
            id,
            n: castOverlap(
              kkRef.actors,
              (t.credits?.cast ?? []).map((c) => c.name),
            ),
          });
      }
      const good = scored.filter((s) => s.n >= 2);
      if (good.length !== 1) return { patch: base, skipped: 'ambiguous' };
      pickId = good[0].id;
    }
    const t = pickId == null ? null : await deps.tmdb.details(kkType, pickId);
    // The hit was already matched on its exact (English) name; the vi-VN details may carry other-language titles, so the
    // type we searched with is known and the year decides.
    if (!t || !verifySameTitle({ ...kkRef, type: kkType }, toRef(t, kkType)))
      return { patch: base, skipped: 'verify-failed' };
    chosen = { t, type: kkType, via: 'name-search' };
  }
  if (!chosen) return { patch: base, skipped: verifyFailed ? 'verify-failed' : 'no-match' };

  // Images (phase 2): upload only what is a gap, then let buildPatch decide.
  const t = chosen.t;
  const gaps = new Set(computeGaps(row, only));
  const stored: Stored = {};
  if (phases.has(2)) {
    if (gaps.has('logoUrl')) {
      const logo = pickBestLogo(t.images?.logos);
      if (logo)
        stored.logoUrl = await deps.images.upload(keyFor('logo', row.slug), tmdbImageUrl(logo.file_path, 'w500'));
    }
    if (gaps.has('posterUrl') && t.poster_path)
      stored.posterUrl = await deps.images.upload(keyFor('poster', row.slug), tmdbImageUrl(t.poster_path, 'w780'));
    if (gaps.has('backdropUrl') && t.backdrop_path)
      stored.backdropUrl = await deps.images.upload(
        keyFor('backdrop', row.slug),
        tmdbImageUrl(t.backdrop_path, 'w1280'),
      );
    const gallery = async (
      kind: 'backdrop' | 'poster',
      list: { file_path: string; vote_average?: number }[] | undefined,
      n: number,
      size: string,
    ) => {
      const out: string[] = [];
      for (const img of [...(list ?? [])].sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0)).slice(0, n)) {
        const k = await deps.images.upload(
          galleryKeyFor(kind, row.slug, out.length + 1),
          tmdbImageUrl(img.file_path, size),
        );
        if (k) out.push(k);
      }
      return out;
    };
    if (gaps.has('backdrops') && deps.opts.backdrops > 0)
      stored.backdrops = await gallery('backdrop', t.images?.backdrops, deps.opts.backdrops, 'w780');
    if (gaps.has('posters') && deps.opts.posters > 0)
      stored.posters = await gallery('poster', t.images?.posters, deps.opts.posters, 'w500');
  }

  const patch = buildPatch(row, { kk, tmdb: t, tmdbId: String(t.id), stored, kkVerified: true, only });
  return {
    patch,
    via: chosen.via,
    tmdbId: String(t.id),
    credits: phases.has(3) ? t.credits : undefined,
    companies: phases.has(3) ? t.production_companies : undefined,
  };
}
