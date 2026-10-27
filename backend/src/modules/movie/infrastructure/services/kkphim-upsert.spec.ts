import { buildUpsertData, buildEnrichmentData, parseDurationMinutes } from './kkphim-upsert';

const item = (o: any = {}) => ({ name: 'N', slug: 's', origin_name: 'O', content: 'KK text', category: [{ name: 'Drama' }], tmdb: { id: '5', type: 'movie', vote_average: 0 },
  year: 2020, episode_current: 'Full', time: '100 phút', quality: 'FHD', lang: 'Vietsub', status: 'completed', modified: { time: '2026-01-02T03:04:05Z' }, ...o });
const ctx = { posterUrl: 'https://p', backdropUrl: 'https://b', mediaType: 'MOVIE' as const, isComplete: true };

describe('buildUpsertData', () => {
  it('does not null out enriched fields when KKPhim sends empty values', () => {
    const d = buildUpsertData(item({ content: '', origin_name: '', category: [], year: 0, tmdb: { id: null, type: null, vote_average: 0 } }),
      { description: 'rich', originalTitle: 'Keep', genres: ['A'], rating: 7.5, releaseDate: new Date('2019-05-05'), externalId: '9' } as any, ctx);
    for (const k of ['description', 'originalTitle', 'genres', 'rating', 'releaseDate', 'externalId']) expect(d).not.toHaveProperty(k);
  });
  it('never replaces an existing rating, releaseDate, description or externalId', () => {
    const d = buildUpsertData(item({ tmdb: { id: '5', type: 'movie', vote_average: 3 } }),
      { description: 'rich', rating: 7.5, releaseDate: new Date('2019-05-05'), externalId: '9' } as any, ctx);
    for (const k of ['description', 'rating', 'releaseDate', 'externalId']) expect(d).not.toHaveProperty(k);
  });
  it('fills those fields for a new movie or an empty existing one', () => {
    const d = buildUpsertData(item({ tmdb: { id: '5', type: 'movie', vote_average: 6.4 } }), null, ctx);
    expect(d).toMatchObject({ description: 'KK text', originalTitle: 'O', genres: ['Drama'], rating: 6.4, externalId: '5' });
    expect((d.releaseDate as Date).getFullYear()).toBe(2020);
  });
  it('always refreshes the per-update KKPhim fields', () => {
    const d = buildUpsertData(item(), { description: 'x' } as any, ctx);
    expect(d).toMatchObject({ episodeCurrent: 'Full', quality: 'FHD', lang: 'Vietsub', time: '100 phút', status: 'complete', slug: 's', provider: 'kkphim' });
  });
  it('keeps B2 poster/backdrop paths already stored', () => {
    const d = buildUpsertData(item(), { posterUrl: 'movies/poster/s.webp', backdropUrl: 'movies/backdrop/s.webp' } as any, ctx);
    expect(d).not.toHaveProperty('posterUrl'); expect(d).not.toHaveProperty('backdropUrl');
  });

  it('still lets a non-empty KKPhim title/genres correction reach an existing movie', () => {
    const d = buildUpsertData(item({ origin_name: 'Corrected', category: [{ name: 'Action' }] }), { originalTitle: 'Old', genres: ['Drama'] } as any, ctx);
    expect(d).toMatchObject({ originalTitle: 'Corrected', genres: ['Action'] });
  });
  it('gives a brand-new movie without categories an empty genres array, not NULL', () => {
    const d = buildUpsertData(item({ category: [] }), null, ctx);
    expect(d.genres).toEqual([]);
  });
});

describe('buildUpsertData full metadata', () => {
  const full = item({
    type: 'series', year: 2021, time: '45 phút/tập', trailer_url: 'https://yt/x', actor: ['An', 'Bình', 'đang cập nhật'], director: ['Chi'],
    category: [{ name: 'Hành Động', slug: 'hanh-dong' }], country: [{ name: 'Hàn Quốc', slug: 'han-quoc' }],
  });
  it('writes type, year, countries, slugs, cast, directors, trailer and duration', () => {
    const d = buildUpsertData(full, null, ctx);
    expect(d).toMatchObject({
      kkType: 'series', year: 2021, genres: ['Hành Động'], genreSlugs: ['hanh-dong'], countries: ['Hàn Quốc'], countrySlugs: ['han-quoc'],
      castNames: ['An', 'Bình'], directors: ['Chi'], trailerUrl: 'https://yt/x', duration: 45,
    });
  });
  it('does not erase cast, countries or type when KKPhim sends them empty for an existing movie', () => {
    const d = buildUpsertData(item({ country: [], actor: [], director: [], type: '', trailer_url: '' }),
      { castNames: ['An'], countries: ['Hàn Quốc'], directors: ['Chi'] } as any, ctx);
    for (const k of ['countries', 'countrySlugs', 'castNames', 'directors', 'kkType', 'trailerUrl']) expect(d).not.toHaveProperty(k);
  });
  it('keeps the stored duration', () => {
    expect(buildUpsertData(full, { duration: 100 } as any, ctx)).not.toHaveProperty('duration');
  });
});

describe('parseDurationMinutes', () => {
  it.each([['120 phút', 120], ['45 phút/tập', 45], ['1 giờ 30 phút', 90], ['90', 90]])('%s -> %d', (t, n) => expect(parseDurationMinutes(t)).toBe(n));
  it('is undefined without a number', () => expect(parseDurationMinutes('Đang cập nhật')).toBeUndefined());
});

describe('buildEnrichmentData', () => {
  it('TMDB rating replaces KKPhim rating, other fields fill only empty columns', () => {
    const d = buildEnrichmentData({ originalTitle: 'Keep', imdbId: null, trailerUrl: 'old' } as any,
      { rating: 8.1, originalTitle: 'New', imdbId: 'tt1', trailerUrl: 'new', logoUrl: 'movies/logo/s.webp' });
    expect(d).toEqual({ rating: 8.1, imdbId: 'tt1', logoUrl: 'movies/logo/s.webp' });
  });
  it('ignores empty enrichment', () => {
    expect(buildEnrichmentData(null, { rating: 0, castDetails: [] })).toEqual({});
  });
});

