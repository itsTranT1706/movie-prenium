jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/redis/upstash-redis.module', () => ({ UPSTASH_REDIS_CLIENT: 'REDIS' }));

import { PrismaWatchHistoryRepository } from './prisma-watch-history.repository';

describe('PrismaWatchHistoryRepository.addOrUpdate', () => {
  const mk = (found: any, history: any = null) => {
    const viewEvents: any = { record: jest.fn(async () => undefined) };
    const prisma: any = {
      movie: { findFirst: jest.fn(async () => found), create: jest.fn(), findUnique: jest.fn() },
      watchHistory: {
        findUnique: jest.fn(async () => history),
        upsert: jest.fn(async ({ create }: any) => ({ id: 'h1', ...create, completed: false })),
      },
    };
    return { prisma, viewEvents, repo: new PrismaWatchHistoryRepository(prisma, undefined, viewEvents) };
  };

  beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('never creates a movie from client movieData; rejects when the movie is missing', async () => {
    const { repo, prisma } = mk(null);
    await expect(repo.addOrUpdate('u1', 'ghost', 1, 's', { title: 'Ghost' })).rejects.toThrow('not found');
    expect(prisma.movie.create).not.toHaveBeenCalled();
    expect(prisma.watchHistory.upsert).not.toHaveBeenCalled();
  });

  it('records a view event for a new view, not for the episode already being watched', async () => {
    const first = mk({ id: 'real-id' });
    await first.repo.addOrUpdate('u1', 'oak', 2, 's', undefined, undefined, 'app');
    expect(first.viewEvents.record).toHaveBeenCalledWith({ userId: 'u1', movieId: 'real-id', episodeNumber: 2, platform: 'app' });

    const again = mk({ id: 'real-id' }, { episodeNumber: 2 });
    await again.repo.addOrUpdate('u1', 'oak', 2, 's');
    expect(again.viewEvents.record).not.toHaveBeenCalled();
  });

  it('records history against the existing movie id', async () => {
    const { repo, prisma } = mk({ id: 'real-id' });
    await repo.addOrUpdate('u1', 'oak', 1, 's');
    expect(prisma.watchHistory.upsert.mock.calls[0][0].create.movieId).toBe('real-id');
  });
});
