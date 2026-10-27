jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/redis/upstash-redis.module', () => ({ UPSTASH_REDIS_CLIENT: 'REDIS' }));

import { PrismaWatchHistoryRepository } from './prisma-watch-history.repository';

describe('PrismaWatchHistoryRepository.addOrUpdate', () => {
  const mk = (found: any) => {
    const prisma: any = {
      movie: { findFirst: jest.fn(async () => found), create: jest.fn(), findUnique: jest.fn() },
      watchHistory: {
        findUnique: jest.fn(async () => null),
        upsert: jest.fn(async ({ create }: any) => ({ id: 'h1', ...create, completed: false })),
      },
    };
    return { prisma, repo: new PrismaWatchHistoryRepository(prisma) };
  };

  beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('never creates a movie from client movieData; rejects when the movie is missing', async () => {
    const { repo, prisma } = mk(null);
    await expect(repo.addOrUpdate('u1', 'ghost', 1, 's', { title: 'Ghost' })).rejects.toThrow('not found');
    expect(prisma.movie.create).not.toHaveBeenCalled();
    expect(prisma.watchHistory.upsert).not.toHaveBeenCalled();
  });

  it('records history against the existing movie id', async () => {
    const { repo, prisma } = mk({ id: 'real-id' });
    await repo.addOrUpdate('u1', 'oak', 1, 's');
    expect(prisma.watchHistory.upsert.mock.calls[0][0].create.movieId).toBe('real-id');
  });
});
