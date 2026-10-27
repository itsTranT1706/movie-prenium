jest.mock('uuid', () => ({ v4: () => 'new-uuid' }));
jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/modules/image/image.service', () => ({ ImageService: class {} }));
jest.mock('../adapters/kkphim-movie.provider', () => ({ KKPhimMovieProvider: class {} }));
jest.mock('../adapters/tmdb-movie.provider', () => ({ TMDBMovieProvider: class {} }));
jest.mock('./movie-cast-ingest.service', () => ({ MovieCastIngestService: class {} }));

import { MovieIngestService } from './movie-ingest.service';

const TMDB_LOGO = 'https://image.tmdb.org/t/p/w500/logo.png';
const raw = (o: any = {}) => ({
  name: 'Phim A', slug: 'phim-a', origin_name: 'Film A', type: 'single', year: 2021, content: 'Mo ta',
  poster_url: 'https://phimimg.com/p.jpg', thumb_url: 'https://phimimg.com/t.jpg', time: '90 phút', status: 'completed',
  episode_current: 'Full', quality: 'FHD', lang: 'Vietsub', trailer_url: 'https://youtu.be/x',
  category: [{ name: 'Hanh Dong', slug: 'hanh-dong' }], country: [{ name: 'Han Quoc', slug: 'han-quoc' }],
  actor: ['An', 'Binh'], director: ['Cuong'], tmdb: { id: '55', type: 'movie', vote_average: 5 },
  modified: { time: '2026-01-02T03:04:05Z' }, ...o,
});
const tmdbData = { rating: 7.8, originalTitle: 'Film A', imdbId: 'tt123', originalLanguage: 'ko', logoUrl: TMDB_LOGO };
const castDetails = [{ id: 1, name: 'An', profileUrl: 'actors/1.webp' }];

const mk = (existing: any = null, rawMovie: any = raw()) => {
  const prisma: any = { movie: {
    findFirst: jest.fn(async () => existing),
    create: jest.fn(async ({ data }: any) => ({ id: data.id, mediaType: data.mediaType })),
    update: jest.fn(async ({ where }: any) => ({ id: where.id, mediaType: existing?.mediaType ?? 'MOVIE' })),
  } };
  const kk: any = {
    getRawMovieDetail: jest.fn(async () => rawMovie),
    getMovieImages: jest.fn(async () => ({ posters: ['https://image.tmdb.org/t/p/original/p.jpg'], backdrops: ['https://image.tmdb.org/t/p/original/b.jpg'] })),
  };
  const tmdb: any = { getMovieDetails: jest.fn(async () => tmdbData), getTVShowDetails: jest.fn(async () => tmdbData) };
  const images: any = { processExternalImageUrl: jest.fn(async (_u: string, slug: string, kind: string) => `movies/${kind}/${slug}.webp`) };
  const cast: any = { ingest: jest.fn(async () => castDetails) };
  const events: any = { emit: jest.fn() };
  const svc = new MovieIngestService(prisma, kk, tmdb, images, cast, events);
  return { svc, prisma, kk, tmdb, images, cast, events };
};
const writes = (prisma: any) => [...prisma.movie.create.mock.calls, ...prisma.movie.update.mock.calls].map((c) => c[0]);

describe('MovieIngestService.ingest', () => {
  it('creates a new movie with every field, marks syncedAt and emits movie.saved', async () => {
    const { svc, prisma, cast, events } = mk();
    expect(await svc.ingest('phim-a')).toEqual({ id: 'new-uuid', created: true });
    const data = prisma.movie.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      id: 'new-uuid', slug: 'phim-a', provider: 'kkphim', title: 'Phim A', kkType: 'single', year: 2021, mediaType: 'MOVIE',
      genres: ['Hanh Dong'], genreSlugs: ['hanh-dong'], countries: ['Han Quoc'], countrySlugs: ['han-quoc'],
      castNames: ['An', 'Binh'], directors: ['Cuong'], trailerUrl: 'https://youtu.be/x', duration: 90,
      rating: 7.8, imdbId: 'tt123', logoUrl: 'movies/logo/phim-a.webp', externalId: '55',
      posterUrl: 'movies/poster/phim-a.webp', backdropUrl: 'movies/backdrop/phim-a.webp',
    });
    expect(cast.ingest).toHaveBeenCalledWith('new-uuid', '55', 'movie');
    const finalUpdate = prisma.movie.update.mock.calls[0][0];
    expect(finalUpdate.where).toEqual({ id: 'new-uuid' });
    expect(finalUpdate.data.syncedAt).toBeInstanceOf(Date);
    expect(finalUpdate.data.castDetails).toEqual(castDetails);
    expect(events.emit).toHaveBeenCalledWith('movie.saved', expect.objectContaining({ movieId: 'new-uuid', mediaType: 'MOVIE' }));
  });

  it('re-hosts poster/backdrop on our storage and never writes a tmdb.org link', async () => {
    const { svc, prisma, images } = mk();
    await svc.ingest('phim-a');
    expect(images.processExternalImageUrl).toHaveBeenCalledWith('https://image.tmdb.org/t/p/original/p.jpg', 'phim-a', 'poster');
    const data = prisma.movie.create.mock.calls[0][0].data;
    expect(data.posterUrl).toMatch(/^movies\/poster\/phim-a\.webp$/);
    expect(data.backdropUrl).toMatch(/^movies\/backdrop\/phim-a\.webp$/);
    expect(JSON.stringify(writes(prisma))).not.toContain('tmdb.org');
  });

  it('falls back to the KKPhim CDN link, never tmdb, when re-hosting fails', async () => {
    const { svc, prisma, images } = mk();
    images.processExternalImageUrl.mockImplementation(async (_u: string, slug: string, kind: string) =>
      kind === 'logo' ? `movies/logo/${slug}.webp` : null);
    await svc.ingest('phim-a');
    const data = prisma.movie.create.mock.calls[0][0].data;
    expect(data.posterUrl).toBe('https://phimimg.com/p.jpg');
    expect(data.backdropUrl).toBe('https://phimimg.com/t.jpg');
    expect(JSON.stringify(writes(prisma))).not.toContain('tmdb.org');
  });

  it('does not store a TMDB logo link when logo re-host fails', async () => {
    const { svc, prisma, images } = mk();
    images.processExternalImageUrl.mockImplementation(async (u: string, slug: string, kind: string) =>
      kind === 'logo' ? u : `movies/${kind}/${slug}.webp`);
    await svc.ingest('phim-a');
    expect(prisma.movie.create.mock.calls[0][0].data).not.toHaveProperty('logoUrl');
    expect(JSON.stringify(writes(prisma))).not.toContain('tmdb.org');
  });

  it('refreshes an already complete movie from the KKPhim detail only', async () => {
    const existing = { id: 'm1', mediaType: 'MOVIE', posterUrl: 'movies/poster/phim-a.webp', backdropUrl: 'movies/backdrop/phim-a.webp',
      logoUrl: 'movies/logo/phim-a.webp', castDetails, rating: 7, syncedAt: new Date(), externalId: '55' };
    const { svc, prisma, kk, tmdb, images, cast } = mk(existing);
    expect(await svc.ingest('phim-a')).toEqual({ id: 'm1', created: false });
    expect(kk.getRawMovieDetail).toHaveBeenCalledTimes(1);
    expect(kk.getMovieImages).not.toHaveBeenCalled();
    expect(tmdb.getMovieDetails).not.toHaveBeenCalled();
    expect(tmdb.getTVShowDetails).not.toHaveBeenCalled();
    expect(cast.ingest).not.toHaveBeenCalled();
    expect(images.processExternalImageUrl).not.toHaveBeenCalled();
    expect(prisma.movie.create).not.toHaveBeenCalled();
    const first = prisma.movie.update.mock.calls[0][0].data;
    expect(first).not.toHaveProperty('posterUrl');
    expect(first).not.toHaveProperty('backdropUrl');
    expect(first.episodeCurrent).toBe('Full');
  });

  it('returns null and writes nothing when KKPhim no longer has the movie', async () => {
    const { svc, prisma, tmdb, events } = mk(null, null);
    expect(await svc.ingest('gone')).toBeNull();
    expect(prisma.movie.findFirst).not.toHaveBeenCalled();
    expect(prisma.movie.create).not.toHaveBeenCalled();
    expect(prisma.movie.update).not.toHaveBeenCalled();
    expect(tmdb.getMovieDetails).not.toHaveBeenCalled();
    expect(events.emit).not.toHaveBeenCalled();
  });

  describe('media type', () => {
    it('uses tmdb.type first', async () => {
      const tv = mk(null, raw({ type: 'single', tmdb: { id: '55', type: 'tv' } }));
      await tv.svc.ingest('phim-a');
      expect(tv.prisma.movie.create.mock.calls[0][0].data.mediaType).toBe('TV');
      expect(tv.tmdb.getTVShowDetails).toHaveBeenCalledWith('55');
      expect(tv.tmdb.getMovieDetails).not.toHaveBeenCalled();
      expect(tv.cast.ingest).toHaveBeenCalledWith('new-uuid', '55', 'tv');

      const mv = mk(null, raw({ type: 'series', tmdb: { id: '55', type: 'movie' } }));
      await mv.svc.ingest('phim-a');
      expect(mv.prisma.movie.create.mock.calls[0][0].data.mediaType).toBe('MOVIE');
      expect(mv.tmdb.getMovieDetails).toHaveBeenCalledWith('55');
    });
    it.each(['series', 'hoathinh', 'tvshows'])('treats kkType %s as TV when tmdb.type is missing', async (type) => {
      const { svc, prisma } = mk(null, raw({ type, tmdb: { id: null, type: null } }));
      await svc.ingest('phim-a');
      expect(prisma.movie.create.mock.calls[0][0].data.mediaType).toBe('TV');
    });
    it('treats single as MOVIE when tmdb.type is missing', async () => {
      const { svc, prisma } = mk(null, raw({ type: 'single', tmdb: { id: null, type: null } }));
      await svc.ingest('phim-a');
      expect(prisma.movie.create.mock.calls[0][0].data.mediaType).toBe('MOVIE');
    });
  });

  it('does not fail when cast ingest throws; syncedAt is still set', async () => {
    const { svc, prisma, cast, events } = mk();
    cast.ingest.mockRejectedValue(new Error('boom'));
    await expect(svc.ingest('phim-a')).resolves.toEqual({ id: 'new-uuid', created: true });
    const finalUpdate = prisma.movie.update.mock.calls[0][0];
    expect(finalUpdate.data.syncedAt).toBeInstanceOf(Date);
    expect(finalUpdate.data).not.toHaveProperty('castDetails');
    expect(events.emit).toHaveBeenCalledWith('movie.saved', expect.anything());
  });

  it('still ingests when TMDB enrichment throws', async () => {
    const { svc, prisma, tmdb } = mk();
    tmdb.getMovieDetails.mockRejectedValue(new Error('tmdb down'));
    await expect(svc.ingest('phim-a')).resolves.toMatchObject({ created: true });
    expect(prisma.movie.create.mock.calls[0][0].data).not.toHaveProperty('logoUrl');
  });
});

describe('MovieIngestService: KKPhim wins over TMDB for what it already sent', () => {
  it('keeps the KKPhim trailer and original title on a new movie while TMDB still supplies rating, imdb id and logo', async () => {
    const { svc, prisma, tmdb } = mk();
    tmdb.getMovieDetails.mockResolvedValueOnce({ ...tmdbData, trailerUrl: 'https://youtu.be/from-tmdb', originalTitle: 'TMDB title' });
    await svc.ingest('phim-a');
    const data = prisma.movie.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ trailerUrl: 'https://youtu.be/x', originalTitle: 'Film A', rating: 7.8, imdbId: 'tt123', logoUrl: 'movies/logo/phim-a.webp' });
  });

  it('never stores a relative KKPhim image path when the re-host fails', async () => {
    const { svc, prisma, images } = mk(null, raw({ poster_url: '/upload/p.jpg', thumb_url: '/upload/t.jpg' }));
    images.processExternalImageUrl.mockResolvedValue(null);
    await svc.ingest('phim-a');
    const data = prisma.movie.create.mock.calls[0][0].data;
    expect(data.posterUrl ?? null).toBeNull();
    expect(data.backdropUrl ?? null).toBeNull();
  });
});
