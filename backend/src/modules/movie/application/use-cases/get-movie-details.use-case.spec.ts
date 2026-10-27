// Infrastructure classes are only DI tokens here; mocking them keeps ESM-only dependencies (uuid, sharp) out of the test.
jest.mock('../../infrastructure/adapters', () => ({ StreamingProviderRegistry: class {} }));

import { GetMovieDetailsUseCase, MOVIE_NOT_FOUND } from './get-movie-details.use-case';
import { Movie } from '../../domain';

const stored = Movie.create('id-1', { title: 'T', slug: 'oak', mediaType: 'tv', provider: 'kkphim', genres: [], createdAt: new Date(), updatedAt: new Date() } as any);

const build = (found: Movie | null = stored, sources: any[] = [{ provider: 'kkphim' }]) => {
  const repo: any = {
    findBySlug: jest.fn(async () => found),
    findByExternalId: jest.fn(async () => found),
    save: jest.fn(),
  };
  const registry: any = { getMovieStreams: jest.fn(async () => sources) };
  return { uc: new GetMovieDetailsUseCase(repo, registry), repo, registry };
};

describe('GetMovieDetailsUseCase reads the catalog only', () => {
  it('returns the stored movie with live stream sources and never writes', async () => {
    const { uc, repo, registry } = build();
    const r = await uc.execute('oak');
    expect(r.isSuccess).toBe(true);
    expect(r.value!.movie.id).toBe('id-1');
    expect(r.value!.sources).toEqual([{ provider: 'kkphim' }]);
    expect(registry.getMovieStreams).toHaveBeenCalledWith('oak', 'tv');
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('skips the stream sources for a preview', async () => {
    const { uc, registry } = build();
    const r = await uc.execute('oak', { preview: true });
    expect(r.value!.sources).toEqual([]);
    expect(registry.getMovieStreams).not.toHaveBeenCalled();
  });

  it('looks a numeric identifier up by TMDB id', async () => {
    const { uc, repo } = build();
    await uc.execute('603');
    expect(repo.findByExternalId).toHaveBeenCalledWith('603');
    expect(repo.findBySlug).not.toHaveBeenCalled();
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
