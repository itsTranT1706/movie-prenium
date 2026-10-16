jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/tmdb', () => ({ TMDBApiClient: class {} }));
jest.mock('@/modules/image/image.service', () => ({ ImageService: class {} }));

import { ActorSyncService } from './actor-sync.service';

describe('ActorSyncService.syncPopularActors never stores a TMDB photo link', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const run = async (rehost: (id: number, url?: string | null) => Promise<string | null>) => {
    const upserts: any[] = [];
    const prisma: any = { actor: { upsert: jest.fn(async (a: any) => { upserts.push(a); return { id: 'a1' }; }), update: jest.fn() }, movie: { findMany: jest.fn(async () => []) } };
    const tmdb: any = {
      getPopularPeople: jest.fn(async () => ({ results: [{ id: 7, name: 'Tom Hanks', original_name: 'Tom Hanks', profile_path: '/p.jpg', known_for_department: 'Acting' }] })),
      getPersonMovieCredits: jest.fn(async () => null),
    };
    const images: any = { rehostActorPhoto: jest.fn(rehost) };
    const svc = new ActorSyncService(prisma, tmdb, images);
    const p = svc.syncPopularActors(1);
    await jest.advanceTimersByTimeAsync(4000);
    await p;
    return { upserts, images };
  };

  it('stores the re-hosted path', async () => {
    const { upserts, images } = await run(async (id) => `actors/${id}.webp`);
    expect(images.rehostActorPhoto).toHaveBeenCalledWith('7', 'https://image.tmdb.org/t/p/w500/p.jpg');
    expect(upserts[0].create.profileUrl).toBe('actors/7.webp');
    expect(upserts[0].update.profileUrl).toBe('actors/7.webp');
  });
  it('on failure stores NULL for new actors and never the link', async () => {
    const { upserts } = await run(async () => null);
    expect(upserts[0].create.profileUrl).toBeNull();
    expect('profileUrl' in upserts[0].update).toBe(false);
    expect(JSON.stringify(upserts)).not.toContain('tmdb.org');
  });
});
