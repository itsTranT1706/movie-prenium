jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));

import { PrismaViewCounter } from './prisma-view-counter';

describe('PrismaViewCounter', () => {
  const make = () => {
    const tx = { movie: { updateMany: jest.fn().mockResolvedValue({}) } };
    const prisma: any = { $transaction: jest.fn(async (fn: any) => fn(tx)) };
    return { tx, prisma, counter: new PrismaViewCounter(prisma) };
  };

  it('increments each movie inside one transaction', async () => {
    const { tx, prisma, counter } = make();
    await counter.addViews([{ movieId: 'a', count: 3 }, { movieId: 'b', count: 1 }]);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.movie.updateMany).toHaveBeenCalledWith({ where: { id: 'a' }, data: { viewCount: { increment: 3 } } });
    expect(tx.movie.updateMany).toHaveBeenCalledWith({ where: { id: 'b' }, data: { viewCount: { increment: 1 } } });
  });

  it('skips the DB for an empty list', async () => {
    const { prisma, counter } = make();
    await counter.addViews([]);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
