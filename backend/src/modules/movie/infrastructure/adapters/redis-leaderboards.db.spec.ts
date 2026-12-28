import { Redis } from '@upstash/redis';
import { randomUUID } from 'crypto';
import { RedisLeaderboards } from './redis-leaderboards';

describe('RedisLeaderboards on a real Redis', () => {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    enableTelemetry: false,
  });
  const boards = new RedisLeaderboards(redis);
  // Other suites count views in the same Redis at the same time.
  let tag: string;
  beforeEach(() => (tag = `${randomUUID()}-`));
  const count = (...names: string[]) => Promise.all(names.map((name) => boards.countView(tag + name)));
  const mine = (ids: string[]) => ids.filter((id) => id.startsWith(tag)).map((id) => id.slice(tag.length));
  const drained = async () => {
    const all: { movieId: string; count: number }[] = [];
    await boards.drainViews(async (views) => void all.push(...views));
    return all
      .filter(({ movieId }) => movieId.startsWith(tag))
      .map(({ movieId, count: views }) => ({ movieId: movieId.slice(tag.length), count: views }));
  };

  it('ranks movies by views', async () => {
    await count('a', 'b', 'b');
    expect(mine(await boards.top('daily', 100_000))).toEqual(['b', 'a']);
    expect(mine(await boards.top('monthly', 100_000))).toEqual(['b', 'a']);
    expect(await boards.top('weekly', 1)).toHaveLength(1);
  });

  it('hands over every view once, across many movies', async () => {
    const ids = Array.from({ length: 250 }, (_, i) => `m${i}`);
    await count(...ids, 'm0');
    const views = await drained();
    expect(views).toHaveLength(250);
    expect(views).toContainEqual({ movieId: 'm0', count: 2 });
    expect(await drained()).toEqual([]);
  });

  it('keeps the counts when they could not be stored', async () => {
    await count('a');
    await expect(boards.drainViews(() => Promise.reject(new Error('database down')))).rejects.toThrow('database down');
    await count('a');
    expect(await drained()).toEqual([{ movieId: 'a', count: 2 }]);
  });
});
