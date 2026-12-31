import { PrismaClient } from '@prisma/client';
import { PrismaMovieCatalogWriter } from '@/modules/movie/infrastructure/adapters/prisma-movie-catalog.writer';
import { freshDatabase } from '../../../../../test/support/fresh-database';
import { SyncExclusiveMoviesUseCase } from '../../application';
import { CmsUnavailableError } from '../../domain';
import { PrismaExclusiveLinkRepository } from './prisma-exclusive-link.repository';

describe('following the videos of the CMS', () => {
  const prisma = new PrismaClient();
  const links = new PrismaExclusiveLinkRepository(prisma as any);
  const cache = { clear: jest.fn(async () => undefined) };
  const getMovie = jest.fn();
  const sync = new SyncExclusiveMoviesUseCase(
    { enabled: true, getMovie } as any,
    links,
    new PrismaMovieCatalogWriter(prisma as any),
    cache,
  );
  const dubbed = { audio: ['Tiếng Việt (Thuyết minh)', 'Tiếng Anh'], quality: 'FHD' };
  let movieId: string;

  /** A linked movie that had one episode in English. */
  const linked = async (exclusiveOnly: boolean) => {
    const slug = `sync-${Date.now()}-${exclusiveOnly}`;
    const before = { title: 'Phim', lang: exclusiveOnly ? null : 'Vietsub', quality: 'HD', episodeCurrent: 'Tập 1' };
    movieId = (await prisma.movie.create({ data: { ...before, slug, exclusiveOnly } })).id;
    await links.create({ cmsMovieId: slug, movieId, info: { audio: ['Tiếng Anh'], quality: 'HD' } });
    await prisma.subtitle.create({ data: { movieId, language: 'vi', label: 'Tiếng Việt', url: 'x' } });
  };
  const movie = () =>
    prisma.movie.findUniqueOrThrow({
      where: { id: movieId },
      select: { title: true, lang: true, quality: true, episodeCurrent: true, exclusive: { select: { info: true } } },
    });

  beforeAll(freshDatabase);
  beforeEach(() => {
    jest.clearAllMocks();
    getMovie.mockResolvedValue({ name: 'Tên mới', tmdbType: 'tv', hostedEpisodes: 2, info: dubbed });
  });
  afterEach(() => prisma.movie.deleteMany({ where: { id: movieId } }));
  afterAll(() => prisma.$disconnect());

  it('takes over languages, quality and episodes, but not the title', async () => {
    await linked(true);
    expect(await sync.execute()).toBe(1);
    expect(await movie()).toEqual({
      title: 'Phim',
      lang: 'Vietsub + Thuyết Minh',
      quality: 'FHD',
      episodeCurrent: 'Tập 2',
      exclusive: { info: dubbed },
    });
    expect(cache.clear).toHaveBeenCalledTimes(1);
  });

  it('touches neither the movie nor the cache when there is nothing new', async () => {
    await linked(true);
    await sync.execute();
    const known = await movie();
    cache.clear.mockClear();

    expect(await sync.execute()).toBe(0);
    getMovie.mockResolvedValue(null); // no video for now
    expect(await sync.execute()).toBe(0);
    getMovie.mockRejectedValue(new CmsUnavailableError('off'));
    await expect(sync.execute()).rejects.toBeInstanceOf(CmsUnavailableError);

    expect(await movie()).toEqual(known);
    expect(cache.clear).not.toHaveBeenCalled();
  });

  it('leaves the languages, quality and episodes of a KKPhim movie to KKPhim', async () => {
    await linked(false);
    await sync.execute();
    expect(await movie()).toMatchObject({
      lang: 'Vietsub',
      quality: 'HD',
      episodeCurrent: 'Tập 1',
      exclusive: { info: dubbed },
    });
  });
});
