jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@prisma/client', () => ({ MediaType: { MOVIE: 'MOVIE', TV: 'TV' } }));

import { PrismaMovieRepository } from './prisma-movie.repository';
import { Movie } from '../../domain';

const TMDB = (p: string) => `https://image.tmdb.org/t/p/w780/${p}.jpg`;
const entity = () =>
  Movie.create('id-1', {
    title: 'T', slug: 'oak', mediaType: 'movie', provider: 'kkphim', genres: [],
    posterUrl: TMDB('p'), backdropUrl: TMDB('b'), logoUrl: TMDB('l'),
    backdrops: [TMDB('b1'), 'movies/gallery/backdrop/oak/1.webp', TMDB('b2')],
    posters: [TMDB('p1')],
  } as any);

const mkRepo = () => {
  const writes: { op: string; data: any }[] = [];
  const row = (data: any) => ({ id: 'id-1', createdAt: new Date(), updatedAt: new Date(), ...data });
  const prisma: any = {
    movie: {
      findFirst: jest.fn(async () => null),
      findMany: jest.fn(async () => []),
      create: jest.fn(async ({ data }: any) => { writes.push({ op: 'create', data }); return row(data); }),
      update: jest.fn(async ({ data }: any) => { writes.push({ op: 'update', data }); return row(data); }),
    },
    $transaction: jest.fn(async (ops: any[]) => ops),
  };
  return { repo: new PrismaMovieRepository(prisma), writes, prisma };
};

describe('PrismaMovieRepository never persists TMDB image links', () => {
  it('save() drops TMDB links from poster/backdrop/logo and from the gallery arrays', async () => {
    const { repo, writes } = mkRepo();
    await repo.save(entity());
    const d = writes[0].data;
    expect(d.posterUrl).toBeUndefined();
    expect(d.backdropUrl).toBeUndefined();
    expect(d.logoUrl).toBeUndefined();
    expect(d.backdrops).toEqual(['movies/gallery/backdrop/oak/1.webp']);
    expect(d.posters).toEqual([]);
    expect(JSON.stringify(d)).not.toContain('tmdb.org');
  });

  it('saveBatch() applies the same rule', async () => {
    const { repo, prisma } = mkRepo();
    await repo.saveBatch([entity()]);
    const op = prisma.movie.create.mock.calls[0][0].data;
    expect(JSON.stringify(op)).not.toContain('tmdb.org');
    expect(op.backdrops).toEqual(['movies/gallery/backdrop/oak/1.webp']);
  });

  it('keeps our own paths untouched', async () => {
    const { repo, writes } = mkRepo();
    await repo.save(Movie.create('id-2', { title: 'T', slug: 's2', mediaType: 'movie', provider: 'kkphim', genres: [],
      posterUrl: 'movies/poster/s2.webp', backdropUrl: 'movies/backdrop/s2.webp', backdrops: [], posters: [] } as any));
    expect(writes[0].data.posterUrl).toBe('movies/poster/s2.webp');
    expect(writes[0].data.backdropUrl).toBe('movies/backdrop/s2.webp');
  });
});
