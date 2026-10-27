jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));

import { FilterMoviesUseCase } from './filter-movies.use-case';

const mk = (rows: any[] = [], count = 0) => {
  const calls: any[] = [];
  const prisma: any = {
    $queryRaw: jest.fn(async (sql: any) => { calls.push(sql); return calls.length === 1 ? rows : [{ count: BigInt(count) }]; }),
  };
  return { uc: new FilterMoviesUseCase(prisma), calls };
};
const row = { id: 'm1', slug: 's', title: 'T', mediaType: 'TV', genres: ['Hành Động'], castNames: ['An'], directors: [], countries: ['Hàn Quốc'],
  provider: 'kkphim', createdAt: new Date(), updatedAt: new Date(), backdrops: [], posters: [] };

describe('FilterMoviesUseCase (database only)', () => {
  it('maps rows to movies with the stored cast, director and country and counts pages from the total', async () => {
    const { uc } = mk([row], 45);
    const r = await uc.execute({ limit: 18, page: 2 });
    expect(r.isSuccess).toBe(true);
    const v = r.value;
    expect(v).toMatchObject({ total: 45, page: 2, totalPages: 3 });
    expect(v.movies[0]).toMatchObject({ id: 'm1', mediaType: 'tv', cast: ['An'], country: ['Hàn Quốc'] });
  });

  it('turns every filter into a SQL condition with bound values', async () => {
    const { uc, calls } = mk();
    await uc.execute({ search: 'tham tu', genres: ['hanh-dong', 'hinh-su'], countries: ['han-quoc'], type: 'phim-bo', yearFrom: 2020, yearTo: 2024, languages: ['Thuyết Minh'], page: 3, limit: 10 });
    const sql = calls[0].sql as string; const values = calls[0].values as any[];
    expect(sql).toContain('"genreSlugs" @>');
    expect(sql).toContain('"countrySlugs" &&');
    expect(sql).toContain(`"kkType" = 'series'`);
    expect(sql).toContain('year >=');
    expect(sql).toContain('year <=');
    expect(sql).toContain("unaccent(lang) ILIKE '%thuyet minh%'");
    expect(values).toEqual(expect.arrayContaining([['hanh-dong', 'hinh-su'], ['han-quoc'], 2020, 2024, '%tham tu%', 10, 20]));
  });

  it('matches the search text literally (wildcards escaped)', async () => {
    const { uc, calls } = mk();
    await uc.execute({ search: '100%_x' });
    expect(calls[0].values).toContain('%100\\%\\_x%');
  });

  it('ignores an unknown list type instead of failing', async () => {
    const { uc, calls } = mk();
    await uc.execute({ type: 'phim-sap-chieu' });
    expect(calls[0].sql).not.toContain('kkType');
  });

  it('fails the result when the database fails', async () => {
    const prisma: any = { $queryRaw: jest.fn(async () => { throw new Error('db down'); }) };
    const r = await new FilterMoviesUseCase(prisma).execute({});
    expect(r.isFailure).toBe(true);
  });
});
