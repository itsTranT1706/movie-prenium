jest.mock('../adapters/tmdb-movie.provider', () => ({ TMDBMovieProvider: class {} }));
jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/tmdb', () => ({ TMDBApiClient: class {} }));
jest.mock('@/modules/image/image.service', () => ({ ImageService: class {} }));

import { MovieCastIngestService } from './movie-cast-ingest.service';

const TMDB = (p: string) => `https://image.tmdb.org/t/p/w185/${p}.jpg`;
const cast = [
  { id: 1, name: 'Tom Hanks', originalName: 'Tom Hanks', character: 'Woody', profileUrl: TMDB('a'), order: 0 },
  { id: 2, name: 'Meg Ryan', originalName: 'Meg Ryan', character: 'Annie', profileUrl: null, order: 1 },
];

const mk = (rehost: (id: number, url?: string | null) => Promise<string | null>) => {
  const upserts: any[] = [];
  const prisma: any = {
    movie: { update: jest.fn(async () => ({})) },
    actor: { upsert: jest.fn((args: any) => { upserts.push(args); return { id: `a${upserts.length}` }; }) },
    $transaction: jest.fn(async (ops: any[]) => ops),
  };
  const tmdbProvider: any = { getMovieCast: jest.fn(async () => cast.map((c) => ({ ...c }))) };
  const tmdbClient: any = { getPersonDetails: jest.fn(async () => null) };
  const images: any = { rehostActorPhoto: jest.fn(rehost) };
  const svc = new MovieCastIngestService(prisma, tmdbProvider, tmdbClient, images);
  return { svc, upserts, images, prisma };
};

describe('MovieCastIngestService.ingest never stores a TMDB photo link', () => {
  it('stores the re-hosted path for create and update', async () => {
    const { svc, upserts, images, prisma } = mk(async (id) => `actors/${id}.webp`);
    const members = await svc.ingest('m1', '550', 'movie');
    expect(images.rehostActorPhoto).toHaveBeenCalledWith(1, TMDB('a'));
    expect(upserts[0].create.profileUrl).toBe('actors/1.webp');
    expect(upserts[0].update.profileUrl).toBe('actors/1.webp');
    expect(prisma.movie.update).toHaveBeenCalled();
    expect(members[0].profileUrl).toBe('actors/1.webp');
    expect(JSON.stringify({ upserts, members })).not.toContain('tmdb.org');
  });

  it('on a failed re-host stores NULL for a new actor and leaves an existing photo untouched on update', async () => {
    const { svc, upserts } = mk(async () => null);
    const members = await svc.ingest('m1', '550', 'movie');
    expect(upserts[0].create.profileUrl).toBeNull();
    expect('profileUrl' in upserts[0].update).toBe(false);
    expect(members.every((m) => m.profileUrl === null)).toBe(true);
    expect(JSON.stringify({ upserts, members })).not.toContain('tmdb.org');
  });
});
