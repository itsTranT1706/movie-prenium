jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));

import { PrismaActorMovieMatcher } from './prisma-actor-movie-matcher';

describe('PrismaActorMovieMatcher', () => {
  const make = () => {
    const prisma: any = { movie: { findMany: jest.fn().mockResolvedValue([{ id: 'm' }]) } };
    return { prisma, m: new PrismaActorMovieMatcher(prisma) };
  };

  it('matches KKPhim movies by TMDB id and skips the DB on empty input', async () => {
    const { prisma, m } = make();
    expect(await m.findIdsByTmdbIds([])).toEqual([]);
    expect(prisma.movie.findMany).not.toHaveBeenCalled();
    expect(await m.findIdsByTmdbIds(['1'])).toEqual([{ id: 'm' }]);
    expect(prisma.movie.findMany).toHaveBeenCalledWith({
      where: { externalId: { in: ['1'] }, provider: 'kkphim' },
      select: { id: true },
    });
  });

  it('matches original titles case-insensitively', async () => {
    const { prisma, m } = make();
    expect(await m.findByOriginalTitles([])).toEqual([]);
    await m.findByOriginalTitles(['a']);
    expect(prisma.movie.findMany).toHaveBeenCalledWith({
      where: { originalTitle: { in: ['a'], mode: 'insensitive' }, exclusiveOnly: false },
      select: { id: true, originalTitle: true, releaseDate: true },
    });
  });
});
