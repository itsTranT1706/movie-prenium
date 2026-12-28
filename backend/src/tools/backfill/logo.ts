export interface TmdbLogo {
  file_path: string;
  iso_639_1: string | null;
  vote_average?: number;
  vote_count?: number;
  width?: number;
}

const LANG_RANK: Record<string, number> = { vi: 0, en: 1, '': 2 };

export function pickBestLogo(logos: TmdbLogo[] | undefined): TmdbLogo | null {
  const usable = (logos ?? []).filter(
    (x) => x.file_path && !/\.svg$/i.test(x.file_path) && (x.iso_639_1 ?? '') in LANG_RANK,
  );
  usable.sort(
    (a, b) =>
      LANG_RANK[a.iso_639_1 ?? ''] - LANG_RANK[b.iso_639_1 ?? ''] ||
      (b.vote_average ?? 0) - (a.vote_average ?? 0) ||
      (b.vote_count ?? 0) - (a.vote_count ?? 0),
  );
  return usable[0] ?? null;
}
