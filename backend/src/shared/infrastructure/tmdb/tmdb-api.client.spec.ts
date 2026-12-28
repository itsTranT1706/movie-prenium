import { TMDBApiClient } from './tmdb-api.client';

const client = new TMDBApiClient({ baseUrl: 'https://tmdb.test/3', apiKey: 'bi-mat' } as never);
const answer = (body: unknown, status = 200) =>
  jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('TMDBApiClient', () => {
  afterEach(() => jest.restoreAllMocks());

  it('gives a complete trailer address, an official one first', async () => {
    answer({
      results: [
        { key: 'fan', site: 'YouTube', type: 'Trailer', official: false },
        { key: 'chinh-thuc', site: 'YouTube', type: 'Trailer', official: true },
        { key: 'x', site: 'Vimeo', type: 'Trailer', official: true },
      ],
    });
    expect(await client.getTrailerUrl('movie', 1)).toBe('https://www.youtube.com/watch?v=chinh-thuc');
  });

  it('says nothing when there is no trailer', async () => {
    answer({ results: [{ key: 'x', site: 'YouTube', type: 'Featurette', official: true }] });
    expect(await client.getTrailerUrl('tv', 1)).toBeUndefined();
  });

  it('keeps the API key out of its errors', async () => {
    answer({}, 401);
    const error = (await client.getMovieDetails(9).catch((e: Error) => e)) as Error;
    expect(error).toMatchObject({ status: 401, endpoint: '/movie/9' });
    expect(String(error)).not.toContain('bi-mat');
  });
});
