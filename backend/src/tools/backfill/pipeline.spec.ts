import { processMovie, Deps } from './pipeline';
import { MovieRow } from './gaps';

const row = (o: Partial<MovieRow> = {}): MovieRow => ({ id: 'm', slug: 'oak', title: 'T', originalTitle: 'The End of Oak Street', mediaType: 'MOVIE',
  description: null, externalId: null, imdbId: null, originalLanguage: null, trailerUrl: null, posterUrl: 'movies/poster/oak.webp',
  backdropUrl: 'movies/backdrop/oak.webp', logoUrl: null, backdrops: [], posters: [], genres: ['x'], duration: null, rating: null,
  releaseDate: null, time: null, ...o });

const tmdbFull = (o: any = {}) => ({ id: 1101383, title: 'The End of Oak Street', original_title: 'The End of Oak Street', original_language: 'en', vote_average: 6.43,
  release_date: '2026-08-01', runtime: 100, external_ids: { imdb_id: 'tt27165187' }, overview: 'Ov',
  images: { logos: [{ file_path: '/l.png', iso_639_1: 'en', vote_average: 5 }], backdrops: [{ file_path: '/b1.jpg', iso_639_1: null }, { file_path: '/b2.jpg', iso_639_1: null }], posters: [] },
  credits: { cast: [{ id: 1, name: 'A B' }] }, production_companies: [{ id: 9, name: 'Co' }], ...o });

const mk = (over: Partial<{ kk: any; tmdb: any; phases: number[]; upload: any }> = {}) => {
  const uploads: string[] = [];
  const deps: Deps = {
    kk: { detail: jest.fn(async () => over.kk === undefined ? { movie: { slug: 'oak', name: 'T', origin_name: 'The End of Oak Street', year: 2026, content: 'KK', time: '100 phút', tmdb: { id: '1101383', type: 'movie' }, imdb: { id: 'tt27165187' }, actor: ['A B'] } } : over.kk) } as any,
    tmdb: { details: jest.fn(async () => (over.tmdb === undefined ? tmdbFull() : over.tmdb)), search: jest.fn(async () => []), findByImdb: jest.fn(async () => null) } as any,
    images: { upload: jest.fn(async (key: string) => { uploads.push(key); return over.upload === undefined ? key : over.upload; }) } as any,
    opts: { phases: new Set((over.phases ?? [1, 2, 3]) as any), backdrops: 2, posters: 0 },
  };
  return { deps, uploads };
};

describe('processMovie', () => {
  it('phase 1 only uses KKPhim and never calls TMDB or uploads', async () => {
    const { deps, uploads } = mk({ phases: [1] });
    const o = await processMovie(row(), deps);
    expect(o.patch.description).toBe('KK'); expect(o.patch.duration).toBe(100);
    expect(deps.tmdb.details).not.toHaveBeenCalled(); expect(uploads).toEqual([]);
  });

  it('phase 2 resolves the id from KKPhim, verifies it, and uploads logo + gallery', async () => {
    const { deps, uploads } = mk({ phases: [1, 2] });
    const o = await processMovie(row(), deps);
    expect(o.via).toBe('kkphim'); expect(o.patch.externalId).toBe('1101383'); expect(o.patch.originalLanguage).toBe('en');
    expect(uploads).toEqual(['movies/logo/oak.webp', 'movies/gallery/backdrop/oak/1.webp', 'movies/gallery/backdrop/oak/2.webp']);
    expect(o.patch.logoUrl).toBe('movies/logo/oak.webp');
    expect(o.patch.backdrops).toEqual(['movies/gallery/backdrop/oak/1.webp', 'movies/gallery/backdrop/oak/2.webp']);
  });

  it('uses the row externalId first and the right resource type', async () => {
    const { deps } = mk({ phases: [2] });
    await processMovie(row({ externalId: '55', mediaType: 'TV' }), deps);
    expect(deps.tmdb.details).toHaveBeenCalledWith('tv', '55');
  });

  it('skips with verify-failed when TMDB returns a different title/year/imdb', async () => {
    const { deps } = mk({ phases: [2], tmdb: tmdbFull({ title: 'Totally Different', original_title: 'Totally Different', release_date: '1980-01-01', external_ids: { imdb_id: 'tt999' } }) });
    const o = await processMovie(row({ externalId: '55' }), deps);
    expect(o.skipped).toBe('verify-failed'); expect(o.patch.externalId).toBeUndefined();
  });

  it('falls back to name search; unique hit is accepted and tagged name-search', async () => {
    const { deps } = mk({ phases: [2], kk: { movie: { slug: 'oak', name: 'T', origin_name: 'The End of Oak Street', year: 2026, tmdb: { id: null, type: null } } } });
    (deps.tmdb.search as jest.Mock).mockResolvedValue([{ id: 1101383, title: 'The End of Oak Street', original_title: 'The End of Oak Street', release_date: '2026-08-01' }]);
    const o = await processMovie(row(), deps);
    expect(o.via).toBe('name-search'); expect(o.patch.externalId).toBe('1101383');
  });

  it('ambiguous name search is resolved by cast overlap ≥ 2, otherwise skipped', async () => {
    const hits = [{ id: 1, title: 'Heat', release_date: '1995-01-01' }, { id: 2, title: 'Heat', release_date: '1995-06-01' }];
    const kk = { movie: { slug: 'heat', name: 'Heat', origin_name: 'Heat', year: 1995, tmdb: { id: null, type: null }, actor: ['Al Pacino', 'Robert De Niro'] } };
    const a = mk({ phases: [2], kk });
    (a.deps.tmdb.search as jest.Mock).mockResolvedValue(hits);
    (a.deps.tmdb.details as jest.Mock).mockImplementation(async (_t: string, id: number) => tmdbFull({ id, title: 'Heat', original_title: 'Heat', release_date: '1995-12-15',
      credits: { cast: id === 2 ? [{ id: 1, name: 'Al Pacino' }, { id: 2, name: 'Robert De Niro' }] : [{ id: 3, name: 'X' }] } }));
    expect((await processMovie(row({ slug: 'heat', originalTitle: 'Heat' }), a.deps)).tmdbId).toBe('2');
    const b = mk({ phases: [2], kk: { movie: { ...kk.movie, actor: ['Nobody'] } } });
    (b.deps.tmdb.search as jest.Mock).mockResolvedValue(hits);
    (b.deps.tmdb.details as jest.Mock).mockResolvedValue(tmdbFull({ credits: { cast: [] } }));
    expect((await processMovie(row({ slug: 'heat', originalTitle: 'Heat' }), b.deps)).skipped).toBe('ambiguous');
  });

  it('a failed image upload leaves that field unset instead of a broken key', async () => {
    const { deps } = mk({ phases: [2], upload: null });
    const o = await processMovie(row({ externalId: '1101383' }), deps);
    expect(o.patch.logoUrl).toBeUndefined(); expect(o.patch.backdrops).toBeUndefined();
  });

  it('returns no-gaps without any network call for a complete row', async () => {
    const { deps } = mk();
    const o = await processMovie(row({ description: 'd', externalId: '1', imdbId: 't', originalLanguage: 'en', trailerUrl: 'u', logoUrl: 'movies/logo/oak.webp',
      backdrops: ['a'], posters: ['p'], duration: 1, rating: 1, releaseDate: new Date(), time: '1', originalTitle: 'o' }), deps);
    expect(o.skipped).toBe('no-gaps'); expect(deps.kk.detail).not.toHaveBeenCalled();
  });
});
