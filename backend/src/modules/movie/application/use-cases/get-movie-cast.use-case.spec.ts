jest.mock('../../infrastructure/adapters/tmdb-movie.provider', () => ({ TMDBMovieProvider: class {} }));
jest.mock('../../infrastructure/adapters', () => ({ KKPhimMovieProvider: class {}, TMDBMovieProvider: class {} }));
jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/tmdb', () => ({ TMDBApiClient: class {} }));
jest.mock('@/modules/image/image.service', () => ({ ImageService: class {} }));

import { GetMovieCastUseCase } from './get-movie-cast.use-case';

const TMDB = (p: string) => `https://image.tmdb.org/t/p/w185/${p}.jpg`;
const cast = [{ id: 1, name: 'Tom Hanks', profileUrl: TMDB('a') }, { id: 2, name: 'Meg Ryan', profileUrl: null }] as any;

const mk = (rehost: (id: number, url?: string | null) => Promise<string | null>) => {
  const upserts: any[] = [];
  const prisma: any = {
    movie: { findUnique: jest.fn(async () => ({ _count: { actors: 0 } })), update: jest.fn(async () => ({})) },
    actor: { upsert: jest.fn((args: any) => { upserts.push(args); return { id: `a${upserts.length}` }; }) },
    $transaction: jest.fn(async (ops: any[]) => ops),
  };
  const repo: any = { findBySlug: jest.fn(async () => ({ id: 'm1', title: 'T' })) };
  const images: any = { rehostActorPhoto: jest.fn(rehost) };
  const uc = new GetMovieCastUseCase({} as any, {} as any, repo, prisma, {} as any, images);
  return { uc, upserts, images };
};

describe('GetMovieCastUseCase.syncActorsToDatabase never stores a TMDB photo link', () => {
  it('stores the re-hosted path for create and update', async () => {
    const { uc, upserts, images } = mk(async (id) => `actors/${id}.webp`);
    await (uc as any).syncActorsToDatabase('slug', cast);
    expect(images.rehostActorPhoto).toHaveBeenCalledWith(1, TMDB('a'));
    expect(upserts[0].create.profileUrl).toBe('actors/1.webp');
    expect(upserts[0].update.profileUrl).toBe('actors/1.webp');
    expect(JSON.stringify(upserts)).not.toContain('tmdb.org');
  });
  it('on a failed re-host stores NULL for a new actor and leaves an existing photo untouched on update', async () => {
    const { uc, upserts } = mk(async () => null);
    await (uc as any).syncActorsToDatabase('slug', cast);
    expect(upserts[0].create.profileUrl).toBeNull();
    expect('profileUrl' in upserts[0].update).toBe(false);
    expect(JSON.stringify(upserts)).not.toContain('tmdb.org');
  });
});
