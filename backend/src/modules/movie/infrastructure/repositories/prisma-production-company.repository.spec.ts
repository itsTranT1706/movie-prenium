jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));

import { PrismaProductionCompanyRepository } from './prisma-production-company.repository';

function make() {
  const prisma: any = {
    productionCompany: { findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn() },
  };
  return { prisma, repo: new PrismaProductionCompanyRepository(prisma) };
}

describe('PrismaProductionCompanyRepository', () => {
  it('search/count short-circuit on empty query', async () => {
    const { prisma, repo } = make();
    expect(await repo.search('')).toEqual([]);
    expect(await repo.count('')).toBe(0);
    expect(prisma.productionCompany.findMany).not.toHaveBeenCalled();
  });

  it('list filters case-insensitively and paginates; empty query has no filter', async () => {
    const { prisma, repo } = make();
    prisma.productionCompany.findMany.mockResolvedValue([]);
    await repo.list('abc', 20, 40);
    expect(prisma.productionCompany.findMany).toHaveBeenLastCalledWith({
      where: { name: { contains: 'abc', mode: 'insensitive' } },
      orderBy: { name: 'asc' },
      skip: 40,
      take: 20,
    });
    await repo.list('', 5, 0);
    expect(prisma.productionCompany.findMany).toHaveBeenLastCalledWith({
      where: {},
      orderBy: { name: 'asc' },
      skip: 0,
      take: 5,
    });
  });

  it('countMatching uses the same filter', async () => {
    const { prisma, repo } = make();
    prisma.productionCompany.count.mockResolvedValue(4);
    expect(await repo.countMatching('abc')).toBe(4);
    expect(prisma.productionCompany.count).toHaveBeenCalledWith({
      where: { name: { contains: 'abc', mode: 'insensitive' } },
    });
  });

  it('findByIdOrExternalIdWithMovies matches id or externalId and sorts movies', async () => {
    const { prisma, repo } = make();
    prisma.productionCompany.findFirst.mockResolvedValue(null);
    expect(await repo.findByIdOrExternalIdWithMovies('9')).toBeNull();
    expect(prisma.productionCompany.findFirst).toHaveBeenCalledWith({
      where: { OR: [{ id: '9' }, { externalId: '9' }] },
      include: { movies: { orderBy: { releaseDate: 'desc' } } },
    });
  });
});
