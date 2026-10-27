jest.mock('uuid', () => ({ v4: () => 'new-id' }));

import { AddFavoriteUseCase } from './add-favorite.use-case';

const mk = (o: { syncReturns?: string | null } = {}) => {
  const real = { id: 'real-id', title: 'Real' };
  const catalog: any = {
    findById: jest.fn(async (id: string) => (id === 'real-id' ? real : null)),
    findByExternalId: jest.fn(async () => null),
    findIdBySlug: jest.fn(async () => null),
    upsert: jest.fn(), // the reader has no write side; a use case must never reach for one
  };
  const favoriteRepository: any = { findByUserAndMovie: jest.fn(async () => null), save: jest.fn(async () => undefined) };
  const movieSync: any = { findIdBySlug: jest.fn(async () => (o.syncReturns === undefined ? 'real-id' : o.syncReturns)) };
  return { uc: new AddFavoriteUseCase(favoriteRepository, catalog, movieSync), catalog, favoriteRepository, movieSync };
};
const clientData = { title: 'Client title', slug: 'oak-street', posterUrl: 'https://image.tmdb.org/t/p/w500/a.jpg', description: 'from the client' };

describe('AddFavoriteUseCase never creates a movie from client data', () => {
  it('ingests a missing movie from KKPhim by slug and favorites the stored one', async () => {
    const { uc, catalog, favoriteRepository, movieSync } = mk();
    const r = await uc.execute({ userId: 'u1', movieId: 'oak-street', movieData: clientData });
    expect(r.isFailure).toBe(false);
    expect(movieSync.findIdBySlug).toHaveBeenCalledWith('oak-street');
    expect(catalog.upsert).not.toHaveBeenCalled();
    expect(favoriteRepository.save.mock.calls[0][0].movieId).toBe('real-id');
  });
  it('fails (and writes nothing) when KKPhim does not know the movie', async () => {
    const { uc, catalog, favoriteRepository } = mk({ syncReturns: null });
    const r = await uc.execute({ userId: 'u1', movieId: 'oak-street', movieData: clientData });
    expect(r.isFailure).toBe(true);
    expect(catalog.upsert).not.toHaveBeenCalled();
    expect(favoriteRepository.save).not.toHaveBeenCalled();
  });
  it('fails without calling KKPhim when there is no slug to look the movie up by (numeric id only)', async () => {
    const { uc, movieSync, catalog } = mk();
    const r = await uc.execute({ userId: 'u1', movieId: '12345', movieData: { title: 'x' } });
    expect(r.isFailure).toBe(true);
    expect(movieSync.findIdBySlug).not.toHaveBeenCalled();
    expect(catalog.upsert).not.toHaveBeenCalled();
  });
});
