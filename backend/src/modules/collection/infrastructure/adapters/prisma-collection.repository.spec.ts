jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));

import { PrismaCollectionRepository } from './prisma-collection.repository';

const TMDB = 'https://image.tmdb.org/t/p/w500/a.jpg';
describe('PrismaCollectionRepository never persists TMDB image links', () => {
  const mk = () => {
    const upserts: any[] = [];
    const prisma: any = { collection: { upsert: jest.fn(async (a: any) => { upserts.push(a); return { id: 'c1' }; }) } };
    return { repo: new PrismaCollectionRepository(prisma), upserts };
  };
  it('drops TMDB links in both create and update (with and without a tmdbId)', async () => {
    const { repo, upserts } = mk();
    await repo.upsert({ name: 'N', slug: 'n', tmdbId: '5', posterUrl: TMDB, backdropUrl: 'collections/backdrop/5.webp' });
    await repo.upsert({ name: 'N', slug: 'n', posterUrl: TMDB, backdropUrl: TMDB });
    expect(upserts.length).toBe(2);
    expect(JSON.stringify(upserts)).not.toContain('tmdb.org');
    expect(upserts[0].create.backdropUrl).toBe('collections/backdrop/5.webp');
  });
});
