import { BadRequestException } from '@nestjs/common';
import { GetTopMoviesUseCase } from './get-top-movies.use-case';
import { Movie } from '../../domain';

const mv = (id: string, over: any = {}) =>
  Movie.create(id, {
    title: id,
    mediaType: 'tv',
    genres: ['A'],
    provider: 'kkphim',
    createdAt: new Date(),
    updatedAt: new Date(),
    viewCount: 5,
    isBilingual: true,
    slug: id,
    ...over,
  });

describe('GetTopMoviesUseCase', () => {
  const setup = (ids: string[], movies: Movie[] = []) => {
    const reader: any = { findByIds: jest.fn(async () => movies) };
    const boards: any = { top: jest.fn(async () => ids) };
    return { reader, boards, topMovies: new GetTopMoviesUseCase(reader, boards) };
  };

  it('lists the movies of a board in its order, as cards', async () => {
    const { reader, boards, topMovies } = setup(['b', 'a'], [mv('b'), mv('a')]);
    const cards = await topMovies.execute('weekly', 2);
    expect(boards.top).toHaveBeenCalledWith('weekly', 2);
    expect(reader.findByIds).toHaveBeenCalledWith(['b', 'a']);
    expect(cards.map((m) => m.id)).toEqual(['b', 'a']);
    expect(cards[0]).toMatchObject({
      mediaType: 'TV',
      genres: ['A'],
      viewCount: 5,
      isBilingual: true,
      posterUrl: null,
    });
  });

  it('answers nothing for an empty board and refuses a bad timeframe', async () => {
    const { reader, topMovies } = setup([]);
    expect(await topMovies.execute('monthly')).toEqual([]);
    expect(reader.findByIds).not.toHaveBeenCalled();
    await expect(topMovies.execute('x' as any)).rejects.toBeInstanceOf(BadRequestException);
  });
});
