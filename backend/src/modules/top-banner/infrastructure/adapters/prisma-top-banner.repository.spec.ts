jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));

import { PrismaTopBannerRepository } from './prisma-top-banner.repository';

const TMDB = 'https://image.tmdb.org/t/p/w500/a.jpg';
const mk = () => {
  const calls: any[] = [];
  const ret = (data: any) => ({ id: 'b1', createdAt: new Date(), updatedAt: new Date(), genres: [], ...data });
  const prisma: any = { topBanner: {
    create: jest.fn(async ({ data }: any) => { calls.push(data); return ret(data); }),
    update: jest.fn(async ({ data }: any) => { calls.push(data); return ret(data); }),
  } };
  return { repo: new PrismaTopBannerRepository(prisma), calls };
};

describe('PrismaTopBannerRepository never persists TMDB image links', () => {
  it('create() drops TMDB links but keeps our own paths', async () => {
    const { repo, calls } = mk();
    await repo.create({ title: 'T', posterUrl: TMDB, backdropUrl: 'movies/backdrop/t.webp', logoUrl: TMDB, mediaType: 'MOVIE', genres: [], order: 0, isActive: true } as any);
    expect(JSON.stringify(calls[0])).not.toContain('tmdb.org');
    expect(calls[0].backdropUrl).toBe('movies/backdrop/t.webp');
  });
  it('update() drops TMDB links', async () => {
    const { repo, calls } = mk();
    await repo.update('b1', { posterUrl: TMDB, backdropUrl: TMDB, logoUrl: 'movies/logo/t.webp' } as any);
    expect(JSON.stringify(calls[0])).not.toContain('tmdb.org');
    expect(calls[0].logoUrl).toBe('movies/logo/t.webp');
  });
});
