// Infrastructure classes are only DI tokens here; mocking them keeps ESM-only dependencies (uuid, sharp) out of the test.
jest.mock('../../infrastructure/adapters', () => ({ StreamingProviderRegistry: class {}, TMDBMovieProvider: class {}, KKPhimMovieProvider: class {} }));
jest.mock('@/modules/image/image.service', () => ({ ImageService: class {} }));

import { GetMovieDetailsUseCase } from './get-movie-details.use-case';
import { Movie } from '../../domain';

const TMDB_POSTER = 'https://image.tmdb.org/t/p/w500/p.jpg';
const TMDB_BACKDROP = 'https://image.tmdb.org/t/p/w780/b.jpg';

const baseMovie = (o: Record<string, unknown> = {}) =>
  Movie.create('id-1', {
    title: 'T', slug: 'oak', mediaType: 'movie', provider: 'kkphim', genres: [],
    posterUrl: 'https://phimimg.com/p.webp', backdropUrl: 'https://phimimg.com/b.webp', backdrops: [], posters: [], ...o,
  } as any);

const build = (opts: { images?: any; rehost?: (url: string, slug: string, kind: string) => Promise<string | null | undefined>; movie?: Movie } = {}) => {
  const saved: Movie[] = [];
  const kk: any = {
    getMovieDetails: jest.fn(async () => opts.movie ?? baseMovie()),
    getMovieImages: jest.fn(async () => opts.images ?? { posters: [TMDB_POSTER], backdrops: [TMDB_BACKDROP, 'https://image.tmdb.org/t/p/w780/b2.jpg'] }),
  };
  const repo: any = { save: jest.fn(async (m: Movie) => { saved.push(m); return m; }), findByExternalId: jest.fn() };
  const registry: any = { getMovieStreams: jest.fn(async () => []) };
  const tmdb: any = { getMovieDetails: jest.fn(), getTVShowDetails: jest.fn() };
  const events: any = { emit: jest.fn() };
  const images: any = { processExternalImageUrl: jest.fn(opts.rehost ?? (async (_u: string, slug: string, kind: string) => `movies/${kind}/${slug}.webp`)) };
  const uc = new GetMovieDetailsUseCase(kk, repo, registry, tmdb, events, images);
  return { uc, saved, images };
};

describe('GetMovieDetailsUseCase never persists TMDB image links', () => {
  it('re-hosts the poster and backdrop that KKPhim serves from TMDB and saves our own paths', async () => {
    const { uc, saved, images } = build();
    await uc.execute('oak', { preview: true });
    expect(images.processExternalImageUrl).toHaveBeenCalledWith(TMDB_POSTER, 'oak', 'poster');
    expect(images.processExternalImageUrl).toHaveBeenCalledWith(TMDB_BACKDROP, 'oak', 'backdrop');
    expect(saved[0].posterUrl).toBe('movies/poster/oak.webp');
    expect(saved[0].backdropUrl).toBe('movies/backdrop/oak.webp');
  });

  it('does not copy the TMDB gallery links into backdrops/posters', async () => {
    const { uc, saved } = build();
    await uc.execute('oak', { preview: true });
    expect(JSON.stringify(saved[0].backdrops)).not.toContain('tmdb.org');
    expect(JSON.stringify(saved[0].posters)).not.toContain('tmdb.org');
  });

  it('keeps the existing poster/backdrop when the re-host fails (never falls back to the TMDB link)', async () => {
    const { uc, saved } = build({ rehost: async (url) => url }); // ImageService returns the source URL when the download fails
    await uc.execute('oak', { preview: true });
    expect(saved[0].posterUrl).toBe('https://phimimg.com/p.webp');
    expect(saved[0].backdropUrl).toBe('https://phimimg.com/b.webp');
  });

  it('does not re-download an image that is already on our storage', async () => {
    const { uc, saved, images } = build({ movie: baseMovie({ posterUrl: 'movies/poster/oak.webp', backdropUrl: 'movies/backdrop/oak.webp' }) });
    await uc.execute('oak', { preview: true });
    expect(images.processExternalImageUrl).not.toHaveBeenCalled();
    expect(saved[0].posterUrl).toBe('movies/poster/oak.webp');
  });
});
