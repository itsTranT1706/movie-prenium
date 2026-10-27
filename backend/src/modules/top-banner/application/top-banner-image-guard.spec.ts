jest.mock('@/modules/movie/domain', () => ({ MOVIE_SYNC_PORT: 'MOVIE_SYNC_PORT' }));

import { CreateTopBannerUseCase } from './create-top-banner.use-case';
import { UpdateTopBannerUseCase } from './update-top-banner.use-case';

const TMDB = 'https://image.tmdb.org/t/p/w500/a.jpg';
const repo = () => ({
  findByExternalId: jest.fn(async () => null),
  findById: jest.fn(async () => ({ id: 'b1', slug: 's', movieId: 'm' })),
  create: jest.fn(async (d: any) => ({ id: 'b1', ...d })),
  update: jest.fn(async (_id: string, d: any) => ({ id: 'b1', ...d })),
});
const sync: any = { findIdBySlug: jest.fn(async () => null) };

describe.each([['posterUrl'], ['backdropUrl'], ['logoUrl']])('banner admin APIs reject a TMDB link in %s', (field) => {
  it('create fails with a clear message and writes nothing', async () => {
    const r = repo();
    const out = await new CreateTopBannerUseCase(r as any, sync).execute({ title: 'T', [field]: TMDB } as any);
    expect(out.isFailure).toBe(true);
    expect(out.error?.message).toMatch(/storage|TMDB/i);
    expect(r.create).not.toHaveBeenCalled();
  });
  it('update fails with a clear message and writes nothing', async () => {
    const r = repo();
    const out = await new UpdateTopBannerUseCase(r as any, sync).execute({ id: 'b1', [field]: TMDB } as any);
    expect(out.isFailure).toBe(true);
    expect(out.error?.message).toMatch(/storage|TMDB/i);
    expect(r.update).not.toHaveBeenCalled();
  });
});

it('still accepts our own paths', async () => {
  const r = repo();
  const out = await new CreateTopBannerUseCase(r as any, sync).execute({ title: 'T', posterUrl: 'movies/poster/t.webp', logoUrl: 'movies/logo/t.webp' } as any);
  expect(out.isFailure).toBe(false);
});
