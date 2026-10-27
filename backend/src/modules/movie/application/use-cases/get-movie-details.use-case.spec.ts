// Infrastructure classes are only DI tokens here; mocking them keeps ESM-only dependencies (uuid, sharp) out of the test.
jest.mock('../../infrastructure/adapters', () => ({ StreamingProviderRegistry: class {} }));

import { GetMovieDetailsUseCase, MOVIE_NOT_FOUND } from './get-movie-details.use-case';
import { Movie } from '../../domain';

const stored = Movie.create('id-1', { title: 'T', slug: 'oak', mediaType: 'tv', provider: 'kkphim', genres: [], createdAt: new Date(), updatedAt: new Date() } as any);

const build = (found: Movie | null = stored, sources: any[] = [{ provider: 'kkphim' }]) => {
  const repo: any = { find: jest.fn(async () => found), list: jest.fn(), getCast: jest.fn(), findIdBySlug: jest.fn() };
  const registry: any = { getMovieStreams: jest.fn(async () => sources) };
  return { uc: new GetMovieDetailsUseCase(repo, registry), repo, registry };
};

describe('GetMovieDetailsUseCase reads the catalog only', () => {
  it('returns the stored movie with live stream sources and only reads', async () => {
    const { uc, repo, registry } = build();
    const r = await uc.execute('oak');
    expect(r.isSuccess).toBe(true);
    expect(r.value!.movie.id).toBe('id-1');
    expect(r.value!.sources).toEqual([{ provider: 'kkphim' }]);
    expect(registry.getMovieStreams).toHaveBeenCalledWith('oak', 'tv');
    expect(repo.find).toHaveBeenCalledWith('oak');
  });

  it('skips the stream sources for a preview', async () => {
    const { uc, registry } = build();
    const r = await uc.execute('oak', { preview: true });
    expect(r.value!.sources).toEqual([]);
    expect(registry.getMovieStreams).not.toHaveBeenCalled();
  });

  it('hands a numeric identifier to the reader as is (it resolves TMDB ids)', async () => {
    const { uc, repo } = build();
    await uc.execute('603');
    expect(repo.find).toHaveBeenCalledWith('603');
  });

  it('fails with "not found" for a movie the cron has not stored, without asking KKPhim', async () => {
    const { uc, registry } = build(null);
    const r = await uc.execute('not-yet');
    expect(r.isFailure).toBe(true);
    expect(r.error.message).toBe(MOVIE_NOT_FOUND);
    expect(registry.getMovieStreams).not.toHaveBeenCalled();
  });

  it('still returns the movie when the stream lookup fails', async () => {
    const { uc, registry } = build();
    registry.getMovieStreams.mockRejectedValueOnce(new Error('kk down'));
    const r = await uc.execute('oak');
    expect(r.isSuccess).toBe(true);
    expect(r.value!.sources).toEqual([]);
  });
});
