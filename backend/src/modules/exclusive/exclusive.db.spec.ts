import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaMovieCatalog } from '@/modules/movie/infrastructure/adapters/prisma-movie-catalog';
import { CmsMovie, CmsUnavailableError } from './cms-video.port';
import { ExclusiveAdminService } from './exclusive-admin.service';
import { ExclusivePlaybackService } from './exclusive-playback.service';
import { WatermarkService } from './watermark.service';

jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('uuid', () => ({ v4: () => require('crypto').randomUUID() }));

/** Runs against a real, disposable Postgres holding the schema: TEST_DATABASE_URL=postgresql://... npx jest db.spec */
const url = process.env.TEST_DATABASE_URL;
const withDb = url ? describe : describe.skip;

withDb('exclusive movies', () => {
  const prisma = new PrismaClient({ datasources: { db: { url: url ?? 'postgresql://unused' } } });
  const catalog = new PrismaMovieCatalog(prisma as any);
  const tag = `yy${Date.now()}`;
  const cmsMovie = (id: string, over: Partial<CmsMovie> = {}): CmsMovie => ({
    id: `${tag}-${id}`, slug: `${tag}-${id}`, name: `Phim ${id}`, originName: `Movie ${id}`, year: 2024, tmdbId: null, tmdbType: 'movie', posterUrl: 'https://cms/p',
    hostedEpisodes: 1, type: 'single', overview: 'Nội dung', runtime: 100, releaseDate: '2024-05-01', seasonNumber: null, voteAverage: 7.5,
    backdropUrl: null, logoUrl: null, genres: [{ name: 'Hành Động', slug: 'hanh-dong' }], countries: [],
    episodes: [{ id: 'e1', name: 'Full', number: 1, sources: [{ id: `src-${id}`, serverName: 'PhePhim', protection: 'drm' }] }], ...over,
  });
  let store: Record<string, CmsMovie>;
  let down: boolean;
  const guard = <T>(v: T) => { if (down) throw new CmsUnavailableError('test'); return v; };
  const cms = {
    enabled: true,
    listMovies: jest.fn(async () => guard({ items: Object.values(store), page: 1, pageSize: 24, total: Object.keys(store).length })),
    getMovie: jest.fn(async (id: string) => guard(store[id] ?? null)),
    playback: jest.fn(async (id: string) => guard(id.endsWith('gone') ? null : {
      url: `https://v/${id}`, urlExpiresAt: 'x', protection: id.endsWith('aes') ? 'aes128' as const : 'drm' as const,
      drm: id.endsWith('aes') ? null : { licenseUrl: 'l', token: 't', expiresAt: 'x' },
    })),
    offlineLicense: jest.fn(async (id: string) => guard(id.endsWith('aes') ? null : { licenseUrl: 'l', token: 't', expiresAt: 'x', licenseDurationSec: 604800 })),
  };
  const images = { processExternalImageUrl: jest.fn(async (_: string, slug: string, kind: string) => `movies/${kind}/${slug}.webp`) };
  const cache = { clear: jest.fn(async () => undefined) };
  const gemini = { embedText: jest.fn(async () => [0.1]) };
  const qdrant = { upsertPoints: jest.fn(async () => undefined) };
  const admin = new ExclusiveAdminService(prisma as any, cms as any, catalog, images as any, cache as any, gemini as any, qdrant as any);
  const watermark = new WatermarkService(prisma as any, { get: () => 'secret' } as any);
  const player = new ExclusivePlaybackService(prisma as any, cms as any, watermark);
  let userId: string;

  const kk = (slug: string, over = {}) => prisma.movie.create({ data: { title: slug, slug: `${tag}-${slug}`, provider: 'kkphim', genres: [], backdrops: [], posters: [], ...over } });
  const linkOf = (cmsId: string) => prisma.exclusiveMovie.findUnique({ where: { cmsMovieId: `${tag}-${cmsId}` } });

  beforeAll(async () => { userId = (await prisma.user.create({ data: { email: `${tag}@t.t`, password: 'x' } })).id; });
  beforeEach(() => { store = {}; down = false; jest.clearAllMocks(); for (const id of ['a', 'b']) store[`${tag}-${id}`] = cmsMovie(id); });
  afterEach(async () => { await prisma.movie.deleteMany({ where: { slug: { startsWith: tag } } }); });
  afterAll(async () => { await prisma.user.delete({ where: { id: userId } }); await prisma.$disconnect(); });

  describe('linking', () => {
    it('creates a CMS-only movie with our own copies of the pictures, searchable by meaning', async () => {
      const link = await admin.link({ cmsMovieId: `${tag}-a` }, 'admin1');
      const movie = await prisma.movie.findUnique({ where: { id: link.movieId } });
      expect(movie).toMatchObject({
        slug: `${tag}-a`, title: 'Phim a', originalTitle: 'Movie a', exclusiveOnly: true, provider: 'cms', mediaType: 'MOVIE', kkType: 'single', year: 2024,
        genres: ['Hành Động'], posterUrl: `movies/poster/${tag}-a.webp`, rating: 7.5, duration: 100,
      });
      expect(movie!.syncedAt).not.toBeNull();
      expect(link).toMatchObject({ isActive: true, linkedBy: 'admin1' });
      expect(cache.clear).toHaveBeenCalled();
      await new Promise((r) => setTimeout(r, 20));
      expect(qdrant.upsertPoints).toHaveBeenCalledWith([{ id: link.movieId, vector: [0.1] }]);
    });

    it('still creates it when a picture or the embedding fails, storing no foreign address', async () => {
      images.processExternalImageUrl.mockResolvedValueOnce('https://cms/p');
      gemini.embedText.mockRejectedValueOnce(new Error('quota'));
      const link = await admin.link({ cmsMovieId: `${tag}-a` }, 'admin1');
      expect((await prisma.movie.findUnique({ where: { id: link.movieId } }))!.posterUrl).toBeNull();
    });

    it('links to the movie the admin picked and leaves that movie as it is', async () => {
      const m = await kk('kk');
      await admin.link({ cmsMovieId: `${tag}-a`, movieId: m.id }, 'admin1');
      expect(await prisma.movie.findUnique({ where: { id: m.id } })).toMatchObject({ title: 'kk', exclusiveOnly: false });
      expect(await prisma.movie.count({ where: { slug: `${tag}-a` } })).toBe(0);
    });

    it('refuses to create a second movie with the same slug, even when told to', async () => {
      const m = await kk('a');
      const error = await admin.link({ cmsMovieId: `${tag}-a`, createAnyway: true }, 'x').catch((e) => e);
      expect(error).toBeInstanceOf(ConflictException);
      expect(error.getResponse()).toMatchObject({ code: 'MOVIE_EXISTS', canCreateAnyway: false, movies: [{ id: m.id }] });
    });

    it('asks before creating a movie with a known TMDB id, which may be another season', async () => {
      const tmdbId = String(Date.now());
      store[`${tag}-a`].tmdbId = tmdbId;
      await kk('season-1', { externalId: tmdbId });
      const error = await admin.link({ cmsMovieId: `${tag}-a` }, 'x').catch((e) => e);
      expect(error.getResponse()).toMatchObject({ code: 'MOVIE_EXISTS', canCreateAnyway: true });
      expect((await admin.link({ cmsMovieId: `${tag}-a`, createAnyway: true }, 'x')).isActive).toBe(true);
    });

    it('links each CMS movie and each catalog movie once', async () => {
      const m = await kk('kk');
      await admin.link({ cmsMovieId: `${tag}-a`, movieId: m.id }, 'x');
      await expect(admin.link({ cmsMovieId: `${tag}-a` }, 'x')).rejects.toMatchObject({ response: { code: 'ALREADY_LINKED' } });
      await expect(admin.link({ cmsMovieId: `${tag}-b`, movieId: m.id }, 'x')).rejects.toMatchObject({ response: { code: 'ALREADY_LINKED' } });
      expect(await prisma.movie.count({ where: { slug: `${tag}-b` } })).toBe(0);
    });

    it('refuses what does not exist', async () => {
      await expect(admin.link({ cmsMovieId: 'nope' }, 'x')).rejects.toBeInstanceOf(NotFoundException);
      await expect(admin.link({ cmsMovieId: `${tag}-a`, movieId: 'nope' }, 'x')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('lists CMS movies with their link and the catalog movie of the same slug', async () => {
      const same = await kk('b');
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      const { items } = await admin.listCmsMovies({});
      expect(items.find((i) => i.id === `${tag}-a`)).toMatchObject({ link: { isActive: true, movie: { slug: `${tag}-a` } }, suggestion: null });
      expect(items.find((i) => i.id === `${tag}-b`)).toMatchObject({ link: null, suggestion: { id: same.id } });
    });

    it('moves, switches off and removes a link without deleting the movie', async () => {
      const m = await kk('kk');
      const link = await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      expect(await admin.update(link.id, { movieId: m.id, isActive: false })).toMatchObject({ movieId: m.id, isActive: false });
      expect(await catalog.find(`${tag}-a`)).toBeNull();
      await admin.remove(link.id);
      expect(await linkOf('a')).toBeNull();
      expect(await prisma.movie.count({ where: { slug: `${tag}-a` } })).toBe(1);
      expect(cache.clear).toHaveBeenCalledTimes(3);
      await expect(admin.update('nope', { isActive: true })).rejects.toBeInstanceOf(NotFoundException);
      await expect(admin.remove('nope')).rejects.toBeInstanceOf(NotFoundException);
      // the hidden movie is offered again
      expect((await admin.listCmsMovies({})).items.find((i) => i.id === `${tag}-a`)!.suggestion).toMatchObject({ slug: `${tag}-a` });
    });

    it('says so when the CMS is down', async () => {
      down = true;
      await expect(admin.listCmsMovies({})).rejects.toMatchObject({ status: 503, response: { code: 'EXCLUSIVE_UNAVAILABLE' } });
      await expect(admin.link({ cmsMovieId: `${tag}-a` }, 'x')).rejects.toMatchObject({ status: 503, response: { code: 'EXCLUSIVE_UNAVAILABLE' } });
    });
  });

  describe('watching', () => {
    const viewer = () => ({ userId, ip: '1.2.3.4' });
    beforeEach(async () => { store[`${tag}-a`].episodes[0].sources.push({ id: 'src-aes', serverName: 'B', protection: 'aes128' }, { id: 'src-gone', serverName: 'C', protection: 'drm' }); });

    it('lists the episodes without any playback address', async () => {
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      const { episodes } = await player.episodes(`${tag}-a`);
      expect(episodes[0].sources).toHaveLength(3);
      expect(JSON.stringify(episodes)).not.toMatch(/https?:/);
    });

    it('gives a DRM video with the account code, and records who got it', async () => {
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      const first = await player.playback(`${tag}-a`, 'src-a', viewer());
      expect(first).toMatchObject({ url: 'https://v/src-a', drm: { token: 't' } });
      expect(first.watermark).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
      expect((await player.playback(`${tag}-a`, 'src-a', viewer())).watermark).toBe(first.watermark);
      expect((await prisma.user.findUnique({ where: { watermarkCode: first.watermark! } }))!.id).toBe(userId);
      expect(await prisma.exclusivePlayback.findFirst({ where: { userId } })).toMatchObject({ sourceId: 'src-a', kind: 'stream', ip: '1.2.3.4' });
    });

    it('gives an AES video without a code', async () => {
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      expect((await player.playback(`${tag}-a`, 'src-aes', viewer())).watermark).toBeNull();
    });

    it('refuses a source of another movie, an unlinked movie, a disabled link and a deleted video', async () => {
      const link = await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      await expect(player.playback(`${tag}-a`, 'src-b', viewer())).rejects.toBeInstanceOf(NotFoundException);
      await expect(player.playback(`${tag}-b`, 'src-b', viewer())).rejects.toBeInstanceOf(NotFoundException);
      expect(cms.playback).not.toHaveBeenCalled();
      await expect(player.playback(`${tag}-a`, 'src-gone', viewer())).rejects.toBeInstanceOf(NotFoundException);
      await admin.update(link.id, { isActive: false });
      await expect(player.playback(`${tag}-a`, 'src-a', viewer())).rejects.toBeInstanceOf(NotFoundException);
      await expect(player.episodes(`${tag}-a`)).rejects.toBeInstanceOf(NotFoundException);
      expect(await prisma.exclusivePlayback.count({ where: { movie: { slug: `${tag}-a` } } })).toBe(0);
    });

    it('allows a download: a license for DRM, the playlist only for AES', async () => {
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      expect(await player.offline(`${tag}-a`, 'src-a', viewer())).toMatchObject({ url: 'https://v/src-a', drm: { licenseDurationSec: 604800 }, watermark: expect.any(String) });
      expect(await player.offline(`${tag}-a`, 'src-aes', viewer())).toMatchObject({ protection: 'aes128', drm: null });
      expect(await prisma.exclusivePlayback.count({ where: { userId, kind: 'offline' } })).toBe(2);
    });

    it('says so when the CMS is down', async () => {
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      down = true;
      await expect(player.playback(`${tag}-a`, 'src-a', viewer())).rejects.toMatchObject({ status: 503, response: { code: 'EXCLUSIVE_UNAVAILABLE' } });
    });

    it('never plays a DRM video without a code to trace it', async () => {
      await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      await prisma.user.update({ where: { id: userId }, data: { watermarkCode: null } });
      const noSecret = new ExclusivePlaybackService(prisma as any, cms as any, new WatermarkService(prisma as any, { get: () => undefined } as any));
      await expect(noSecret.playback(`${tag}-a`, 'src-a', viewer())).rejects.toMatchObject({ status: 503, response: { code: 'EXCLUSIVE_UNAVAILABLE' } });
    });

    it('forgets records after 90 days', async () => {
      const link = await admin.link({ cmsMovieId: `${tag}-a` }, 'x');
      const row = (days: number) => ({ userId, movieId: link.movieId, sourceId: `d${days}`, createdAt: new Date(Date.now() - days * 86400_000) });
      await prisma.exclusivePlayback.createMany({ data: [row(91), row(89)] });
      await player.deleteOldRecords();
      expect((await prisma.exclusivePlayback.findMany({ where: { movieId: link.movieId } })).map((r) => r.sourceId)).toEqual(['d89']);
    });
  });
});
