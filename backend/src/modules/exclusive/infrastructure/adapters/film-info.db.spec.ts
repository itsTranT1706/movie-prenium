import { PrismaClient } from '@prisma/client';
import { PrismaMovieCatalogReader } from '@/modules/movie/infrastructure/adapters/prisma-movie-catalog.reader';
import { freshDatabase } from '../../../../../test/support/fresh-database';
import { PrismaExclusiveLinkRepository } from './prisma-exclusive-link.repository';

describe('film info of the movies we host', () => {
  const prisma = new PrismaClient();
  const links = new PrismaExclusiveLinkRepository(prisma as any);
  const catalog = new PrismaMovieCatalogReader(prisma as any);
  const info = { ageRating: 'PG-13', imdbRating: 8.4, rottenTomatoes: 92, studios: [{ name: 'Legendary' }] };
  const slug = `info-${Date.now()}`;
  let movieId: string;

  beforeAll(async () => {
    await freshDatabase();
    movieId = (await prisma.movie.create({ data: { title: 'Phim', slug, exclusiveOnly: true } })).id;
  });
  afterAll(async () => {
    await prisma.movie.delete({ where: { id: movieId } });
    await prisma.$disconnect();
  });

  const onPage = async () => (await catalog.find(slug))?.info;
  const onCard = async () => (await catalog.findByIds([movieId], { includeExclusive: true }))[0]?.info;

  it('is on the page and on the card while the link is on, and goes when the CMS drops it', async () => {
    const link = await links.create({ cmsMovieId: slug, movieId, info });
    expect([await onPage(), await onCard()]).toEqual([info, info]);

    await links.update(link.id, { isActive: false });
    expect([await onPage(), await onCard()]).toEqual([undefined, undefined]);

    await links.update(link.id, { isActive: true });
    await links.saveInfo(link.id, null);
    expect([await onPage(), await onCard()]).toEqual([undefined, undefined]);
    await expect(links.saveInfo('nope', info)).rejects.toMatchObject({ code: 'LINK_NOT_FOUND' });
  });
});
