import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { freshDatabase } from '../../../../../test/support/fresh-database';
import { PrismaMovieCatalogReader } from '@/modules/movie/infrastructure/adapters/prisma-movie-catalog.reader';
import { PrismaMovieCatalogWriter } from '@/modules/movie/infrastructure/adapters/prisma-movie-catalog.writer';
import {
  DownloadExclusiveUseCase,
  EpisodePictureService,
  ExclusiveMovieFactory,
  ExclusiveSourceService,
  GetExclusiveEpisodesUseCase,
  LinkCmsMovieUseCase,
  ListCmsMoviesUseCase,
  PurgePlaybackRecordsUseCase,
  RefreshExclusiveMovieUseCase,
  RemoveExclusiveLinkUseCase,
  StreamExclusiveUseCase,
  UpdateExclusiveLinkUseCase,
  WatermarkService,
} from '../../application';
import { CmsMovie, CmsUnavailableError } from '../../domain';
import { PrismaExclusiveLinkRepository } from './prisma-exclusive-link.repository';
import { PrismaPlaybackRecordRepository } from './prisma-playback-record.repository';
import { PrismaWatermarkRepository } from './prisma-watermark.repository';

describe('exclusive movies', () => {
  const prisma = new PrismaClient();
  const catalog = new PrismaMovieCatalogReader(prisma as any);
  const writer = new PrismaMovieCatalogWriter(prisma as any);
  const tag = `yy${Date.now()}`;
  const cmsMovie = (id: string, over: Partial<CmsMovie> = {}): CmsMovie => ({
    id: `${tag}-${id}`,
    slug: `${tag}-${id}`,
    name: `Phim ${id}`,
    originName: `Movie ${id}`,
    year: 2024,
    tmdbId: null,
    tmdbType: 'movie',
    posterUrl: 'https://cms/p',
    hostedEpisodes: 1,
    type: 'single',
    overview: 'Nội dung',
    runtime: 100,
    releaseDate: '2024-05-01',
    seasonNumber: null,
    voteAverage: 7.5,
    backdropUrl: null,
    logoUrl: null,
    genres: [{ name: 'Hành Động', slug: 'hanh-dong' }],
    countries: [],
    episodes: [
      { id: 'e1', name: 'Full', number: 1, sources: [{ id: `src-${id}`, serverName: 'PhePhim', protection: 'drm' }] },
    ],
    ...over,
  });
  let store: Record<string, CmsMovie>;
  let down: boolean;
  const guard = <T>(v: T) => {
    if (down) throw new CmsUnavailableError('test');
    return v;
  };
  const cms = {
    enabled: true,
    listMovies: jest.fn(async () =>
      guard({ items: Object.values(store), page: 1, pageSize: 24, total: Object.keys(store).length }),
    ),
    getMovie: jest.fn(async (id: string) => guard(store[id] ?? null)),
    playback: jest.fn(async (id: string) =>
      guard(
        id.endsWith('gone')
          ? null
          : {
              url: `https://v/${id}`,
              urlExpiresAt: 'x',
              protection: id.endsWith('aes') ? ('aes128' as const) : ('drm' as const),
              drm: id.endsWith('aes') ? null : { licenseUrl: 'l', token: 't', expiresAt: 'x' },
            },
      ),
    ),
    schedule: jest.fn(async () => null),
    offlineLicense: jest.fn(async (id: string) =>
      guard(id.endsWith('aes') ? null : { licenseUrl: 'l', token: 't', expiresAt: 'x', licenseDurationSec: 604800 }),
    ),
  };
  const images = {
    processExternalImageUrl: jest.fn(async (_: string, slug: string, kind: string) => `movies/${kind}/${slug}.webp`),
    rehostActorPhoto: jest.fn(async (id: number) => `actors/${id}.webp`),
  };
  const paul = {
    id: Date.now(),
    name: 'Timothée Chalamet',
    originalName: 'Timothée Chalamet',
    character: 'Paul',
    profileUrl: 'https://image.tmdb.org/t/p/w500/p.jpg',
    order: 0,
    actorName: 'Timothée Chalamet',
  };
  const credits = jest.fn(async () => ({ cast: [paul], directors: ['Denis Villeneuve'] }));
  const enricher = { enrich: jest.fn(), credits };
  const cache = { clear: jest.fn(async () => undefined) };
  const gemini = { embedText: jest.fn(async () => [0.1]) };
  const qdrant = { upsertPoints: jest.fn(async () => undefined) };
  const links = new PrismaExclusiveLinkRepository(prisma as any);
  const records = new PrismaPlaybackRecordRepository(prisma as any);
  const factory = new ExclusiveMovieFactory(links, writer, gemini, qdrant as any, enricher, images as any);
  const linkMovie = new LinkCmsMovieUseCase(cms, links, cache, writer, factory);
  const refresh = new RefreshExclusiveMovieUseCase(cms, links, cache, writer, factory);
  const updateLink = new UpdateExclusiveLinkUseCase(links, cache);
  const removeLink = new RemoveExclusiveLinkUseCase(links, cache);
  const listCmsMovies = new ListCmsMoviesUseCase(cms, links);
  const sources = new ExclusiveSourceService(links, cms);
  const watermark = (secret?: string) =>
    new WatermarkService(new PrismaWatermarkRepository(prisma as any), { get: () => secret } as any);
  const stream = new StreamExclusiveUseCase(cms, records, sources, watermark('secret'));
  const download = new DownloadExclusiveUseCase(cms, records, sources, watermark('secret'));
  const episodesOf = new GetExclusiveEpisodesUseCase(sources, new EpisodePictureService(images as any));
  let userId: string;

  const kk = (slug: string, over = {}) =>
    prisma.movie.create({
      data: {
        title: slug,
        slug: `${tag}-${slug}`,
        provider: 'kkphim',
        genres: [],
        backdrops: [],
        posters: [],
        ...over,
      },
    });
  const linkOf = (cmsId: string) => prisma.exclusiveMovie.findUnique({ where: { cmsMovieId: `${tag}-${cmsId}` } });

  beforeAll(async () => {
    await freshDatabase();
    userId = (await prisma.user.create({ data: { email: `${tag}@t.t`, password: 'x' } })).id;
  });
  beforeEach(() => {
    store = {};
    down = false;
    jest.clearAllMocks();
    for (const id of ['a', 'b']) store[`${tag}-${id}`] = cmsMovie(id);
  });
  afterEach(async () => {
    await prisma.movie.deleteMany({ where: { slug: { startsWith: tag } } });
  });
  afterAll(async () => {
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  describe('linking', () => {
    it('creates a CMS-only movie with our own copies of the pictures, searchable by meaning', async () => {
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'admin1');
      const movie = await prisma.movie.findUnique({ where: { id: link.movieId } });
      expect(movie).toMatchObject({
        slug: `${tag}-a`,
        title: 'Phim a',
        originalTitle: 'Movie a',
        exclusiveOnly: true,
        provider: 'cms',
        mediaType: 'MOVIE',
        kkType: 'single',
        year: 2024,
        genres: ['Hành Động'],
        posterUrl: `movies/poster/${tag}-a.webp`,
        rating: 7.5,
        duration: 100,
      });
      expect(movie!.syncedAt).not.toBeNull();
      expect(link).toMatchObject({ isActive: true, linkedBy: 'admin1' });
      expect(cache.clear).toHaveBeenCalled();
      expect(enricher.credits).not.toHaveBeenCalled(); // it has no TMDB id
      await new Promise((r) => setTimeout(r, 20));
      expect(qdrant.upsertPoints).toHaveBeenCalledWith([{ id: link.movieId, vector: [0.1] }]);
    });

    it('still creates it when a picture or the embedding fails, storing no foreign address', async () => {
      images.processExternalImageUrl.mockResolvedValueOnce('https://cms/p');
      gemini.embedText.mockRejectedValueOnce(new Error('quota'));
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'admin1');
      expect((await prisma.movie.findUnique({ where: { id: link.movieId } }))!.posterUrl).toBeNull();
    });

    it('takes the cast and directors from TMDB, with a page for each actor, and keeps them when TMDB fails', async () => {
      Object.assign(store[`${tag}-a`], { tmdbId: `${paul.id}1`, tmdbType: 'tv', seasonNumber: 2 });
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'admin1');
      expect(enricher.credits).toHaveBeenCalledWith(`${paul.id}1`, 'tv', 2);
      const stored = () =>
        prisma.movie.findUnique({
          where: { id: link.movieId },
          select: { castNames: true, directors: true, castDetails: true, actors: { select: { externalId: true } } },
        });
      const { actorName: _, ...member } = paul;
      const expected = {
        castNames: ['Timothée Chalamet'],
        directors: ['Denis Villeneuve'],
        castDetails: [{ ...member, profileUrl: `actors/${paul.id}.webp` }],
        actors: [{ externalId: String(paul.id) }],
      };
      expect(await stored()).toEqual(expected);
      enricher.credits.mockRejectedValueOnce(new Error('TMDB is down'));
      await refresh.execute(link.id);
      expect(await stored()).toEqual(expected);
      await prisma.actor.deleteMany({ where: { externalId: String(paul.id) } });
    });

    it('brings later changes in the CMS to the movie, which keeps its address', async () => {
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'admin1');
      const changed = store[`${tag}-a`];
      Object.assign(changed, { slug: `${tag}-renamed`, name: 'Tên mới', voteAverage: 6.24, info: { quality: '4K' } });
      Object.assign(changed, {
        trailerUrl: 'https://youtu.be/5wUzpKCAD6k',
        posterUrl: 'https://cms/assets/1a0ef880-6a4e-4a31-a80d-c15a79230764',
      });
      cache.clear.mockClear();
      await refresh.execute(link.id);
      expect(await prisma.movie.findUnique({ where: { id: link.movieId } })).toMatchObject({
        slug: `${tag}-a`,
        title: 'Tên mới',
        rating: 6.24,
        quality: '4K',
        trailerUrl: 'https://youtu.be/5wUzpKCAD6k',
        posterUrl: `movies/poster/${tag}-a-1a0ef880.webp`,
        exclusiveOnly: true,
      });
      expect(cache.clear).toHaveBeenCalled();
    });

    it('gives a movie of KKPhim the age rating and scores only', async () => {
      const m = await kk('kk');
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a`, movieId: m.id }, 'x');
      store[`${tag}-a`].info = { ageRating: 'T16' };
      await refresh.execute(link.id);
      expect(await catalog.findById(m.id)).toMatchObject({ title: 'kk', info: { ageRating: 'T16' } });
      await expect(refresh.execute('nope')).rejects.toMatchObject({ code: 'LINK_NOT_FOUND' });
    });

    it('links to the movie the admin picked and leaves that movie as it is', async () => {
      const m = await kk('kk');
      await linkMovie.execute({ cmsMovieId: `${tag}-a`, movieId: m.id }, 'admin1');
      expect(await prisma.movie.findUnique({ where: { id: m.id } })).toMatchObject({
        title: 'kk',
        exclusiveOnly: false,
      });
      expect(await prisma.movie.count({ where: { slug: `${tag}-a` } })).toBe(0);
    });

    it('refuses to create a second movie with the same slug, even when told to', async () => {
      const m = await kk('a');
      const error = await linkMovie.execute({ cmsMovieId: `${tag}-a`, createAnyway: true }, 'x').catch((e) => e);
      expect(error).toBeInstanceOf(ConflictException);
      expect(error.getResponse()).toMatchObject({
        code: 'MOVIE_EXISTS',
        canCreateAnyway: false,
        movies: [{ id: m.id }],
      });
    });

    it('asks before creating a movie with a known TMDB id, which may be another season', async () => {
      const tmdbId = String(Date.now());
      store[`${tag}-a`].tmdbId = tmdbId;
      await kk('season-1', { externalId: tmdbId });
      const error = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x').catch((e) => e);
      expect(error.getResponse()).toMatchObject({ code: 'MOVIE_EXISTS', canCreateAnyway: true });
      expect((await linkMovie.execute({ cmsMovieId: `${tag}-a`, createAnyway: true }, 'x')).isActive).toBe(true);
    });

    it('links each CMS movie and each catalog movie once', async () => {
      const m = await kk('kk');
      await linkMovie.execute({ cmsMovieId: `${tag}-a`, movieId: m.id }, 'x');
      await expect(linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x')).rejects.toMatchObject({
        code: 'ALREADY_LINKED',
      });
      await expect(linkMovie.execute({ cmsMovieId: `${tag}-b`, movieId: m.id }, 'x')).rejects.toMatchObject({
        code: 'ALREADY_LINKED',
      });
      expect(await prisma.movie.count({ where: { slug: `${tag}-b` } })).toBe(0);
    });

    it('refuses what does not exist', async () => {
      await expect(linkMovie.execute({ cmsMovieId: 'nope' }, 'x')).rejects.toBeInstanceOf(NotFoundException);
      await expect(linkMovie.execute({ cmsMovieId: `${tag}-a`, movieId: 'nope' }, 'x')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('lists CMS movies with their link and the catalog movie of the same slug', async () => {
      const same = await kk('b');
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      const { items } = await listCmsMovies.execute({});
      expect(items.find((i) => i.id === `${tag}-a`)).toMatchObject({
        link: { isActive: true, movie: { slug: `${tag}-a` } },
        suggestion: null,
      });
      expect(items.find((i) => i.id === `${tag}-b`)).toMatchObject({ link: null, suggestion: { id: same.id } });
    });

    it('moves, switches off and removes a link without deleting the movie', async () => {
      const m = await kk('kk');
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      expect(await updateLink.execute(link.id, { movieId: m.id, isActive: false })).toMatchObject({
        movieId: m.id,
        isActive: false,
      });
      expect(await catalog.find(`${tag}-a`)).toBeNull();
      await removeLink.execute(link.id);
      expect(await linkOf('a')).toBeNull();
      expect(await prisma.movie.count({ where: { slug: `${tag}-a` } })).toBe(1);
      expect(cache.clear).toHaveBeenCalledTimes(3);
      await expect(updateLink.execute('nope', { isActive: true })).rejects.toMatchObject({ code: 'LINK_NOT_FOUND' });
      await expect(removeLink.execute('nope')).rejects.toMatchObject({ code: 'LINK_NOT_FOUND' });
      // the hidden movie is offered again
      expect((await listCmsMovies.execute({})).items.find((i) => i.id === `${tag}-a`)!.suggestion).toMatchObject({
        slug: `${tag}-a`,
      });
    });

    it('says so when the CMS is down', async () => {
      down = true;
      await expect(listCmsMovies.execute({})).rejects.toMatchObject({
        status: 503,
        code: 'EXCLUSIVE_UNAVAILABLE',
      });
      await expect(linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x')).rejects.toMatchObject({
        status: 503,
        code: 'EXCLUSIVE_UNAVAILABLE',
      });
    });
  });

  describe('watching', () => {
    const viewer = () => ({ userId, ip: '1.2.3.4' });
    beforeEach(async () => {
      store[`${tag}-a`].episodes[0].sources.push(
        { id: 'src-aes', serverName: 'B', protection: 'aes128' },
        { id: 'src-gone', serverName: 'C', protection: 'drm' },
      );
    });

    it('lists the episodes without any playback address', async () => {
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      const { episodes } = await episodesOf.execute(`${tag}-a`);
      expect(episodes[0].sources).toHaveLength(3);
      expect(JSON.stringify(episodes)).not.toMatch(/https?:/);
    });

    it('gives a DRM video with the account code, and records who got it', async () => {
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      const first = await stream.execute(`${tag}-a`, 'src-a', viewer());
      expect(first).toMatchObject({ url: 'https://v/src-a', drm: { token: 't' } });
      expect(first.watermark).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
      expect((await stream.execute(`${tag}-a`, 'src-a', viewer())).watermark).toBe(first.watermark);
      expect((await prisma.user.findUnique({ where: { watermarkCode: first.watermark } }))!.id).toBe(userId);
      expect(await prisma.exclusivePlayback.findFirst({ where: { userId } })).toMatchObject({
        sourceId: 'src-a',
        kind: 'stream',
        ip: '1.2.3.4',
      });
    });

    it('puts the same code on an AES video', async () => {
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      const aes = await stream.execute(`${tag}-a`, 'src-aes', viewer());
      expect(aes.watermark).toBe((await stream.execute(`${tag}-a`, 'src-a', viewer())).watermark);
    });

    it('refuses a source of another movie, an unlinked movie, a disabled link and a deleted video', async () => {
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      await expect(stream.execute(`${tag}-a`, 'src-b', viewer())).rejects.toBeInstanceOf(NotFoundException);
      await expect(stream.execute(`${tag}-b`, 'src-b', viewer())).rejects.toBeInstanceOf(NotFoundException);
      expect(cms.playback).not.toHaveBeenCalled();
      await expect(stream.execute(`${tag}-a`, 'src-gone', viewer())).rejects.toBeInstanceOf(NotFoundException);
      await updateLink.execute(link.id, { isActive: false });
      await expect(stream.execute(`${tag}-a`, 'src-a', viewer())).rejects.toBeInstanceOf(NotFoundException);
      await expect(episodesOf.execute(`${tag}-a`)).rejects.toBeInstanceOf(NotFoundException);
      expect(await prisma.exclusivePlayback.count({ where: { movie: { slug: `${tag}-a` } } })).toBe(0);
    });

    it('allows a download: a license for DRM, the playlist only for AES', async () => {
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      expect(await download.execute(`${tag}-a`, 'src-a', viewer())).toMatchObject({
        url: 'https://v/src-a',
        drm: { licenseDurationSec: 604800 },
        watermark: expect.any(String),
      });
      expect(await download.execute(`${tag}-a`, 'src-aes', viewer())).toMatchObject({
        protection: 'aes128',
        drm: null,
      });
      expect(await prisma.exclusivePlayback.count({ where: { userId, kind: 'offline' } })).toBe(2);
    });

    it('says so when the CMS is down', async () => {
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      down = true;
      await expect(stream.execute(`${tag}-a`, 'src-a', viewer())).rejects.toMatchObject({
        status: 503,
        code: 'EXCLUSIVE_UNAVAILABLE',
      });
    });

    it('never plays a DRM video without a code to trace it', async () => {
      await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      await prisma.user.update({ where: { id: userId }, data: { watermarkCode: null } });
      const noSecret = new StreamExclusiveUseCase(cms, records, sources, watermark());
      await expect(noSecret.execute(`${tag}-a`, 'src-a', viewer())).rejects.toMatchObject({
        status: 503,
        code: 'EXCLUSIVE_UNAVAILABLE',
      });
    });

    it('forgets records after 90 days', async () => {
      const link = await linkMovie.execute({ cmsMovieId: `${tag}-a` }, 'x');
      const row = (days: number) => ({
        userId,
        movieId: link.movieId,
        sourceId: `d${days}`,
        createdAt: new Date(Date.now() - days * 86400_000),
      });
      await prisma.exclusivePlayback.createMany({ data: [row(91), row(89)] });
      await new PurgePlaybackRecordsUseCase(records).execute();
      const left = await prisma.exclusivePlayback.findMany({ where: { movieId: link.movieId } });
      expect(left.map((r) => r.sourceId)).toEqual(['d89']);
    });
  });
});
