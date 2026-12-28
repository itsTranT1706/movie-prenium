import { GetMovieDetailsUseCase } from './get-movie-details.use-case';

const setup = (stored: object | null) => {
  const catalog = { find: jest.fn(() => Promise.resolve(stored)) };
  const streams = { bySlug: jest.fn(() => Promise.resolve(['s'])), byTmdbId: jest.fn(() => Promise.resolve(['t'])) };
  return { details: new GetMovieDetailsUseCase(catalog as never, streams as never), streams };
};

describe('GetMovieDetailsUseCase', () => {
  it('reads the movie from the catalog without asking the provider', async () => {
    const { details, streams } = setup({ slug: 'oak' });
    expect(await details.movie('oak')).toEqual({ slug: 'oak' });
    expect(streams.bySlug).not.toHaveBeenCalled();
  });

  it.each([null, { slug: undefined }])('does not know a movie stored as %j', async (stored) => {
    expect(await setup(stored).details.movie('x')).toBeNull();
  });

  it('looks sources up by the slug of the stored movie, also when asked by TMDB id', async () => {
    const { details, streams } = setup({ slug: 'oak' });
    expect(await details.sources('55')).toEqual(['s']);
    expect(streams.bySlug).toHaveBeenCalledWith('oak');
  });

  it('falls back to the TMDB id, never to an unknown slug', async () => {
    const { details, streams } = setup(null);
    expect(await details.sources('55')).toEqual(['t']);
    expect(await details.sources('khong-co')).toEqual([]);
    expect(streams.byTmdbId).toHaveBeenCalledTimes(1);
  });
});
