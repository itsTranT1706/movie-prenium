jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));

import { GetMovieCastUseCase } from './get-movie-cast.use-case';

const stored = [
  { id: 1, name: 'Tom Hanks', originalName: 'Tom Hanks', character: 'Woody', profileUrl: 'actors/1.webp', order: 0 },
  { id: 2, name: 'Meg Ryan', originalName: 'Meg Ryan', character: 'Annie', profileUrl: null, order: 1 },
];

const mk = (movie: any, row: any) => {
  const prisma: any = {
    movie: {
      findUnique: jest.fn(async () => row),
      update: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
    actor: { upsert: jest.fn(), create: jest.fn(), update: jest.fn() },
    $transaction: jest.fn(),
  };
  const repo: any = {
    findBySlug: jest.fn(async () => movie),
    findByExternalId: jest.fn(async () => movie),
  };
  return { uc: new GetMovieCastUseCase(repo, prisma), prisma, repo };
};

describe('GetMovieCastUseCase (database only)', () => {
  it('returns stored castDetails', async () => {
    const { uc, repo } = mk({ id: 'm1' }, { castDetails: stored, castNames: ['x'] });
    const res = await uc.execute('some-slug');
    expect(res.isSuccess).toBe(true);
    expect(res.value).toEqual(stored);
    expect(repo.findBySlug).toHaveBeenCalledWith('some-slug');
  });

  it('resolves numeric ids via external id', async () => {
    const { uc, repo } = mk({ id: 'm1' }, { castDetails: stored, castNames: [] });
    await uc.execute('123');
    expect(repo.findByExternalId).toHaveBeenCalledWith('123');
    expect(repo.findBySlug).not.toHaveBeenCalled();
  });

  it('falls back to castNames when castDetails is empty', async () => {
    const { uc } = mk({ id: 'm1' }, { castDetails: null, castNames: ['A', 'B'] });
    const res = await uc.execute('s');
    expect(res.value!.map((c) => c.name)).toEqual(['A', 'B']);
    expect(res.value![0]).toMatchObject({ character: 'Actor', profileUrl: null, order: 0 });
  });

  it('returns an empty list for an unknown movie', async () => {
    const { uc, prisma } = mk(null, null);
    const res = await uc.execute('nope');
    expect(res.isSuccess).toBe(true);
    expect(res.value).toEqual([]);
    expect(prisma.movie.findUnique).not.toHaveBeenCalled();
  });

  it('never writes', async () => {
    const { uc, prisma } = mk({ id: 'm1' }, { castDetails: stored, castNames: [] });
    await uc.execute('s');
    await mk({ id: 'm1' }, { castDetails: null, castNames: ['A'] }).uc.execute('s');
    for (const fn of [
      prisma.movie.update, prisma.movie.create, prisma.movie.upsert, prisma.movie.delete,
      prisma.actor.upsert, prisma.actor.create, prisma.actor.update, prisma.$transaction,
    ]) {
      expect(fn).not.toHaveBeenCalled();
    }
  });
});
