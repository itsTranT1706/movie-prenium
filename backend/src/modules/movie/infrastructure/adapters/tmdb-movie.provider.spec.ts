import { TMDBMovieProvider } from './tmdb-movie.provider';

const person = (id: number, name: string, job = 'Director', original_name = name) => ({ id, name, original_name, job });

describe('TMDBMovieProvider.getDirectors', () => {
  const client = { getCredits: jest.fn(), getSeasonCrew: jest.fn() };
  const provider = new TMDBMovieProvider(client as any, {} as any);
  beforeEach(() => jest.resetAllMocks());

  it('takes the directors of a film from its crew, by a name we can read', async () => {
    client.getCredits.mockResolvedValue({
      cast: [],
      crew: [person(1, 'Denis Villeneuve'), person(2, 'Hans Zimmer', 'Composer'), person(3, '王', 'Director', 'Wang')],
    });
    expect(await provider.getDirectors('438631', 'movie')).toEqual(['Denis Villeneuve', 'Wang']);
  });

  it('takes those of a show from the episodes of the season, each once', async () => {
    client.getSeasonCrew.mockResolvedValue([person(1, 'Mark Mylod'), person(1, 'Mark Mylod')]);
    expect(await provider.getDirectors('224377', 'tv', 2)).toEqual(['Mark Mylod']);
    expect(client.getSeasonCrew).toHaveBeenCalledWith('224377', 2);
  });

  it('answers with nobody when TMDB fails', async () => {
    client.getCredits.mockRejectedValue(new Error('500'));
    expect(await provider.getDirectors('1', 'movie')).toEqual([]);
  });
});
