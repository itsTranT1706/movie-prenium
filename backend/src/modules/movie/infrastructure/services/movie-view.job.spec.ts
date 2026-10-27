jest.mock('@/shared/infrastructure/redis/upstash-redis.module', () => ({ UPSTASH_REDIS_CLIENT: 'REDIS' }));

import { MovieViewJob } from './movie-view.job';

describe('MovieViewJob', () => {
  const make = (redis?: any) => {
    const counter = { addViews: jest.fn().mockResolvedValue(undefined) };
    return { counter, job: new MovieViewJob(counter as any, redis) };
  };

  it('skips without redis', async () => {
    const { counter, job } = make(undefined);
    await job.syncViewsToDatabase();
    expect(counter.addViews).not.toHaveBeenCalled();
  });

  it('does nothing when there are no keys', async () => {
    const redis = { scan: jest.fn().mockResolvedValue(['0', []]), mget: jest.fn(), del: jest.fn() };
    const { counter, job } = make(redis);
    await job.syncViewsToDatabase();
    expect(counter.addViews).not.toHaveBeenCalled();
    expect(redis.del).not.toHaveBeenCalled();
  });

  it('scans all pages, sends positive counts and deletes the keys', async () => {
    const redis = {
      scan: jest.fn().mockResolvedValueOnce(['5', ['movie:views:a']]).mockResolvedValueOnce(['0', ['movie:views:b', 'movie:views:c']]),
      mget: jest.fn().mockResolvedValue(['4', '0', null]),
      del: jest.fn().mockResolvedValue(3),
    };
    const { counter, job } = make(redis);
    await job.syncViewsToDatabase();
    expect(counter.addViews).toHaveBeenCalledWith([{ movieId: 'a', count: 4 }]);
    expect(redis.del).toHaveBeenCalledWith('movie:views:a', 'movie:views:b', 'movie:views:c');
  });

  it('keeps the redis keys when the DB write fails', async () => {
    const redis = { scan: jest.fn().mockResolvedValue(['0', ['movie:views:a']]), mget: jest.fn().mockResolvedValue(['2']), del: jest.fn() };
    const { counter, job } = make(redis);
    counter.addViews.mockRejectedValue(new Error('db'));
    await job.syncViewsToDatabase();
    expect(redis.del).not.toHaveBeenCalled();
  });
});
