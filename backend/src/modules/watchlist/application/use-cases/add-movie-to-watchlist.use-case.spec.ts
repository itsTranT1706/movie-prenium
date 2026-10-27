jest.mock('uuid', () => ({ v4: () => 'new-id' }));

import { AddMovieToWatchlistUseCase } from './add-movie-to-watchlist.use-case';

const mk = (o: { syncReturns?: string | null } = {}) => {
  const movieRepository: any = {
    findById: jest.fn(async (id: string) => (id === 'real-id' ? { id: 'real-id', title: 'Real' } : null)),
    findByExternalId: jest.fn(async () => null),
    findBySlug: jest.fn(async () => null),
    save: jest.fn(),
  };
  const watchlistRepository: any = {
    findByIdAndUser: jest.fn(async () => ({ id: 'w1' })),
    countMoviesInWatchlist: jest.fn(async () => 0),
    isMovieInWatchlist: jest.fn(async () => false),
    addMovie: jest.fn(async () => undefined),
  };
  const movieSync: any = { findIdBySlug: jest.fn(async () => (o.syncReturns === undefined ? 'real-id' : o.syncReturns)) };
  return { uc: new AddMovieToWatchlistUseCase(watchlistRepository, movieRepository, movieSync), movieRepository, watchlistRepository, movieSync };
};
const input = (movieId: string, movieData?: any) => ({ watchlistId: 'w1', userId: 'u1', movieId, movieData });

describe('AddMovieToWatchlistUseCase never creates a movie from client data', () => {
  it('ingests a missing movie from KKPhim by slug and adds the stored one', async () => {
    const { uc, movieRepository, watchlistRepository, movieSync } = mk();
    const r = await uc.execute(input('oak-street', { title: 'Client', slug: 'oak-street', posterUrl: 'https://image.tmdb.org/t/p/w500/a.jpg' }));
    expect(r.isFailure).toBe(false);
    expect(movieSync.findIdBySlug).toHaveBeenCalledWith('oak-street');
    expect(movieRepository.save).not.toHaveBeenCalled();
    expect(watchlistRepository.addMovie).toHaveBeenCalledWith('w1', 'real-id', undefined);
  });
  it('fails and writes nothing when KKPhim does not know the movie', async () => {
    const { uc, movieRepository, watchlistRepository } = mk({ syncReturns: null });
    const r = await uc.execute(input('oak-street', { title: 'Client' }));
    expect(r.isFailure).toBe(true);
    expect(movieRepository.save).not.toHaveBeenCalled();
    expect(watchlistRepository.addMovie).not.toHaveBeenCalled();
  });
});
