import { KkphimClient } from './kkphim.client';
import { KkphimMovieSource, parseDurationMinutes } from './kkphim-movie-source';

const raw = (o: any = {}) => ({
  name: 'Phim A',
  slug: 'phim-a',
  origin_name: 'Film A',
  type: 'single',
  year: 2021,
  content: ' Mo ta ',
  poster_url: 'https://phimimg.com/p.jpg',
  thumb_url: 'https://phimimg.com/t.jpg',
  time: '1 giờ 30 phút',
  status: 'completed',
  episode_current: 'Full',
  quality: 'FHD',
  lang: 'Vietsub',
  trailer_url: 'https://youtu.be/x',
  category: [{ name: 'Hanh Dong', slug: 'hanh-dong' }],
  country: [{ name: 'Han Quoc', slug: 'han-quoc' }],
  actor: ['An', 'đang cập nhật'],
  director: ['Cuong'],
  tmdb: { id: '55', type: 'movie', vote_average: 6.5 },
  modified: { time: '2026-01-02T03:04:05Z' },
  ...o,
});

const mk = (detail: any, listData: any = { status: true, items: [] }) => {
  const cfg: any = {
    get: (k: string) =>
      (({ 'kkphim.baseUrl': 'https://api.test', 'kkphim.cdnImageUrl': 'https://cdn.test' }) as any)[k],
  };
  const get = jest.fn(async () => ({ data: listData }));
  const kk = new KkphimClient({ axiosRef: { get } } as any, cfg);
  jest.spyOn(kk, 'detail').mockImplementation(async () => detail && { movie: detail, episodes: [] });
  const images = jest.spyOn(kk, 'images').mockImplementation(async () => ({ posters: ['tp'], backdrops: ['tb'] }));
  return { src: new KkphimMovieSource(kk), images, get };
};

describe('KkphimMovieSource.fetch', () => {
  it('normalises the detail and carries the images-API lists', async () => {
    const { src } = mk(raw());
    const r = (await src.fetch('phim-a'))!;
    expect(r.record).toMatchObject({
      slug: 'phim-a',
      tmdbId: '55',
      title: 'Phim A',
      originalTitle: 'Film A',
      mediaType: 'movie',
      kind: 'single',
      description: 'Mo ta',
      year: 2021,
      duration: 90,
      rating: 6.5,
      trailerUrl: 'https://youtu.be/x',
      castNames: ['An'],
      directors: ['Cuong'],
      quality: 'FHD',
      lang: 'Vietsub',
      episodeCurrent: 'Full',
      status: 'complete',
      provider: 'kkphim',
      backdrops: [],
      posters: [],
      genres: [{ name: 'Hanh Dong', slug: 'hanh-dong' }],
      countries: [{ name: 'Han Quoc', slug: 'han-quoc' }],
    });
    expect(r.record.releaseDate!.getFullYear()).toBe(2021);
    expect(r.record.modifiedAt).toEqual(new Date('2026-01-02T03:04:05Z'));
    expect(r.images).toEqual({
      poster: 'https://phimimg.com/p.jpg',
      backdrop: 'https://phimimg.com/t.jpg',
      posters: ['tp'],
      backdrops: ['tb'],
    });
  });
  it('does not call the images API when withImages is false', async () => {
    const { src, images } = mk(raw());
    const r = (await src.fetch('phim-a', { withImages: false }))!;
    expect(images).not.toHaveBeenCalled();
    expect(r.images).toEqual({
      poster: 'https://phimimg.com/p.jpg',
      backdrop: 'https://phimimg.com/t.jpg',
      posters: [],
      backdrops: [],
    });
  });
  it('returns null when the source has no such movie', async () => {
    expect(await mk(null).src.fetch('x')).toBeNull();
  });
  it('survives a failing images API and leaves rating empty at 0', async () => {
    const { src, images } = mk(raw({ tmdb: { id: null, type: null, vote_average: 0 } }));
    images.mockResolvedValue(null);
    const r = (await src.fetch('phim-a'))!;
    expect(r.images.posters).toEqual([]);
    expect(r.record.rating).toBeUndefined();
    expect(r.record.tmdbId).toBeUndefined();
  });
  it.each(['series', 'hoathinh', 'tvshows'])('treats kind %s as tv without tmdb.type', async (type) => {
    const r = (await mk(raw({ type, tmdb: { id: null, type: null } })).src.fetch('s'))!;
    expect(r.record.mediaType).toBe('tv');
  });
  it('uses tmdb.type first and detects ongoing status', async () => {
    const r = (await mk(
      raw({ type: 'single', tmdb: { id: '1', type: 'tv' }, status: 'ongoing', episode_current: 'Tập 3' }),
    ).src.fetch('s'))!;
    expect(r.record).toMatchObject({ mediaType: 'tv', status: 'ongoing' });
  });
});

describe('KkphimMovieSource.recentlyUpdated', () => {
  it('maps list items to stubs with absolute picture links', async () => {
    const { src, get } = mk(null, {
      status: true,
      items: [raw({ poster_url: 'upload/p.jpg', thumb_url: '/upload/t.jpg' })],
    });
    const items = await src.recentlyUpdated(2);
    expect(get).toHaveBeenCalledWith('https://api.test/danh-sach/phim-moi-cap-nhat-v3?page=2', { timeout: 15000 });
    expect(items[0]).toMatchObject({
      slug: 'phim-a',
      name: 'Phim A',
      kind: 'single',
      episodeCurrent: 'Full',
      lang: 'Vietsub',
      tmdbId: '55',
    });
    expect(items[0].modifiedAt).toEqual(new Date('2026-01-02T03:04:05Z'));
    expect(items[0].stub.images).toMatchObject({
      poster: 'https://cdn.test/upload/p.jpg',
      backdrop: 'https://cdn.test/upload/t.jpg',
    });
    expect(items[0].stub.record).toMatchObject({ slug: 'phim-a', title: 'Phim A', description: 'Mo ta' });
    expect(items[0].stub.record.syncedAt).toBeUndefined();
  });
  it('returns [] on a non-ok response and lets network errors throw', async () => {
    expect(await mk(null, { status: false }).src.recentlyUpdated(1)).toEqual([]);
    const m = mk(null);
    m.get.mockRejectedValue(new Error('down'));
    await expect(m.src.recentlyUpdated(1)).rejects.toThrow('down');
  });
});

describe('parseDurationMinutes', () => {
  it.each([
    ['120 phút', 120],
    ['45 phút/tập', 45],
    ['1 giờ 30 phút', 90],
    ['90', 90],
  ])('%s -> %d', (t, n) => expect(parseDurationMinutes(t)).toBe(n));
  it('is undefined without a number', () => expect(parseDurationMinutes('Đang cập nhật')).toBeUndefined());
});
