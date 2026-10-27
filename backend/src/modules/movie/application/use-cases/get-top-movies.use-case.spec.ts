import { BadRequestException } from '@nestjs/common';
import { GetTopMoviesUseCase } from './get-top-movies.use-case';
import { Movie } from '../../domain';

const mv = (id: string, over: any = {}) =>
  Movie.create(id, { title: id, mediaType: 'tv', genres: ['A'], provider: 'kkphim', createdAt: new Date(), updatedAt: new Date(), viewCount: 5, isBilingual: true, slug: id, ...over });

describe('GetTopMoviesUseCase', () => {
  it('without redis lists the most viewed and keeps the card shape', async () => {
    const reader: any = { listTop: jest.fn(async () => [mv('a')]), findByIds: jest.fn() };
    const r = await new GetTopMoviesUseCase(reader).execute('daily', 3);
    expect(reader.listTop).toHaveBeenCalledWith(3);
    expect(r[0]).toMatchObject({ id: 'a', mediaType: 'TV', genres: ['A'], viewCount: 5, isBilingual: true, slug: 'a', posterUrl: null });
  });

  it('with redis resolves the ZSET ids through findByIds in ranking order', async () => {
    const reader: any = { findByIds: jest.fn(async () => [mv('b'), mv('a')]) };
    const redis: any = { zrange: jest.fn(async () => ['b', 'a']) };
    const r = await new GetTopMoviesUseCase(reader, redis).execute('weekly', 2);
    expect(redis.zrange.mock.calls[0][0]).toMatch(/^leaderboard:weekly:/);
    expect(reader.findByIds).toHaveBeenCalledWith(['b', 'a']);
    expect(r.map((m) => m.id)).toEqual(['b', 'a']);
  });

  it('returns [] when the leaderboard is empty and rejects a bad timeframe', async () => {
    const reader: any = { findByIds: jest.fn() };
    const redis: any = { zrange: jest.fn(async () => []) };
    const uc = new GetTopMoviesUseCase(reader, redis);
    expect(await uc.execute('monthly')).toEqual([]);
    expect(reader.findByIds).not.toHaveBeenCalled();
    await expect(uc.execute('x' as any)).rejects.toBeInstanceOf(BadRequestException);
  });
});
