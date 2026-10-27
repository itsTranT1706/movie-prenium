jest.mock('../../../../shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('../../infrastructure/adapters/prisma-collection.repository', () => ({ PrismaCollectionRepository: class {} }));
jest.mock('../../../../shared/infrastructure/tmdb/tmdb-api.client', () => ({ TMDBApiClient: class {} }));
jest.mock('../../../../shared/infrastructure/tmdb/tmdb.config', () => ({ TMDBConfigService: class {} }));
jest.mock('@/modules/image/image.service', () => ({ ImageService: class {} }));

import { ProcessMovieForCollectionUseCase } from './process-movie-for-collection.use-case';

const mk = (rehost: (url: string, key: string) => Promise<string | null>) => {
  const upserts: any[] = [];
  const prisma: any = { movie: { findFirst: jest.fn(async () => null) } };
  const repo: any = { upsert: jest.fn(async (c: any) => { upserts.push(c); return { id: 'col1' }; }), addMovieToCollection: jest.fn() };
  const tmdb: any = {
    getMovieDetails: jest.fn(async () => ({ belongs_to_collection: { id: 5 } })),
    getCollection: jest.fn(async () => ({ name: 'Saga', poster_path: '/p.jpg', backdrop_path: '/b.jpg', overview: 'o', parts: [] })),
  };
  const config: any = { getImageUrl: (p: string, size = 'w500') => `https://image.tmdb.org/t/p/${size}${p}` };
  const images: any = { rehostToKey: jest.fn(rehost) };
  return { uc: new ProcessMovieForCollectionUseCase(prisma, repo, tmdb, config, images), upserts, images };
};
const movie: any = { id: 'm1', title: 'T', externalId: '10', mediaType: 'MOVIE', releaseDate: null, originalTitle: 'T' };

describe('ProcessMovieForCollectionUseCase stores our own collection images, never TMDB links', () => {
  it('re-hosts the collection poster and backdrop and passes our paths to the repository', async () => {
    const { uc, upserts, images } = mk(async (_u, key) => key);
    await (uc as any).processMovie(movie);
    expect(images.rehostToKey).toHaveBeenCalledWith('https://image.tmdb.org/t/p/w500/p.jpg', 'collections/poster/5.webp');
    expect(images.rehostToKey).toHaveBeenCalledWith('https://image.tmdb.org/t/p/w1280/b.jpg', 'collections/backdrop/5.webp');
    expect(upserts[0].posterUrl).toBe('collections/poster/5.webp');
    expect(upserts[0].backdropUrl).toBe('collections/backdrop/5.webp');
  });
  it('passes undefined (column untouched) when a re-host fails', async () => {
    const { uc, upserts } = mk(async () => null);
    await (uc as any).processMovie(movie);
    expect(upserts[0].posterUrl).toBeUndefined();
    expect(upserts[0].backdropUrl).toBeUndefined();
  });
});
