import { buildUpsertData } from './kkphim-upsert';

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
