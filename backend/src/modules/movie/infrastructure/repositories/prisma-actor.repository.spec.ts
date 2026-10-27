jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));

import { PrismaActorRepository } from './prisma-actor.repository';

function make() {
  const prisma: any = {
    $queryRaw: jest.fn(),
    actor: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn() },
  };
  return { prisma, repo: new PrismaActorRepository(prisma) };
}

describe('PrismaActorRepository', () => {
  it('search returns [] and skips the DB on empty query', async () => {
    const { prisma, repo } = make();
    expect(await repo.search('')).toEqual([]);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('search runs the raw query and passes rows through', async () => {
    const { prisma, repo } = make();
    prisma.$queryRaw.mockResolvedValue([{ id: 'a', name: 'X' }]);
    expect(await repo.search('x', 10, 20)).toEqual([{ id: 'a', name: 'X' }]);
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('count converts bigint and returns 0 on empty query', async () => {
    const { prisma, repo } = make();
    expect(await repo.count('')).toBe(0);
    prisma.$queryRaw.mockResolvedValue([{ count: BigInt(7) }]);
    expect(await repo.count('x')).toBe(7);
  });

  it('list and countAll use name order and pagination', async () => {
    const { prisma, repo } = make();
    prisma.actor.findMany.mockResolvedValue([]);
    prisma.actor.count.mockResolvedValue(3);
    await repo.list(20, 40);
    expect(prisma.actor.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' }, skip: 40, take: 20 });
    expect(await repo.countAll()).toBe(3);
  });

  it('findByExternalIdWithMovies applies provider filter and ordering only when asked', async () => {
    const { prisma, repo } = make();
    prisma.actor.findUnique.mockResolvedValue(null);
    await repo.findByExternalIdWithMovies('1', { provider: 'kkphim', newestFirst: true });
    expect(prisma.actor.findUnique).toHaveBeenLastCalledWith({
      where: { externalId: '1' },
      include: { movies: { where: { provider: 'kkphim' }, orderBy: { releaseDate: 'desc' } } },
    });
    await repo.findByExternalIdWithMovies('1');
    expect(prisma.actor.findUnique).toHaveBeenLastCalledWith({
      where: { externalId: '1' },
      include: { movies: {} },
    });
  });
});
