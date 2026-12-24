import { PrismaClient } from '@prisma/client';
import { MovieRecord } from '../../domain';
import { PrismaMovieCatalog } from './prisma-movie-catalog';

jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('uuid', () => ({ v4: () => require('crypto').randomUUID() }));

/** Runs against a real, disposable Postgres holding the schema: TEST_DATABASE_URL=postgresql://... npx jest db.spec */
const url = process.env.TEST_DATABASE_URL;
const withDb = url ? describe : describe.skip;

withDb('exclusive movies in the catalog', () => {
  const prisma = new PrismaClient({ datasources: { db: { url: url ?? 'postgresql://unused' } } });
  const catalog = new PrismaMovieCatalog(prisma as any);
  const tag = `zz${Date.now()}`;
  const base = { genres: ['Hành Động'], genreSlugs: [tag], countries: [], backdrops: [], posters: [], viewCount: 2_000_000_000 };
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    const add = async (name: string, exclusiveOnly: boolean, active: boolean | null) => {
      const m = await prisma.movie.create({
        data: {
          ...base, title: `${tag} ${name}`, slug: `${tag}-${name}`, exclusiveOnly, provider: exclusiveOnly ? 'cms' : 'kkphim', castNames: ['An'],
          ...(active === null ? {} : { exclusive: { create: { cmsMovieId: `${tag}-${name}`, isActive: active } } }),
        },
      });
      ids[name] = m.id;
    };
    await add('plain', false, null);
    await add('both', false, true);
    await add('only', true, true);
    await add('off', true, false);
    await add('unlinked', true, null);
  });
  afterAll(async () => {
    await prisma.movie.deleteMany({ where: { slug: { startsWith: tag } } });
    await prisma.$disconnect();
  });

  const names = (movies: { slug?: string }[]) => movies.map((m) => m.slug!.replace(`${tag}-`, '')).filter((n) => n in ids).sort();

  it('keeps a CMS-only movie out of browse lists, and marks the ones we host', async () => {
    const page = await catalog.list({ genres: [tag], page: 1, limit: 50 });
    expect(names(page.items)).toEqual(['both', 'plain']);
    expect(page.total).toBe(2);
    expect(page.items.map((m) => [m.slug!.replace(`${tag}-`, ''), m.isExclusive]).sort()).toEqual([['both', true], ['plain', false]]);
  });

  it('finds it by text while its link is active, each movie once', async () => {
    expect(names((await catalog.list({ text: tag, page: 1, limit: 50 })).items)).toEqual(['both', 'only', 'plain']);
  });

  it('keeps it out of the top list', async () => {
    expect(names(await catalog.listTop(50))).toEqual(['both', 'plain']);
  });

  it('returns it by id only when the caller asks for exclusive movies', async () => {
    const all = Object.values(ids);
    expect(names(await catalog.findByIds(all))).toEqual(['both', 'plain']);
    expect(names(await catalog.findByIds(all, { includeExclusive: true }))).toEqual(['both', 'only', 'plain']);
  });

  it('opens its page only while its link is active', async () => {
    expect((await catalog.find(`${tag}-only`))?.isExclusive).toBe(true);
    expect((await catalog.find(`${tag}-plain`))?.isExclusive).toBe(false);
    for (const hidden of ['off', 'unlinked']) {
      expect(await catalog.find(`${tag}-${hidden}`)).toBeNull();
      expect(await catalog.findById(ids[hidden])).toBeNull();
      expect(await catalog.getCast(`${tag}-${hidden}`)).toEqual([]);
    }
  });

  it('lists the movies we host, newest link first, with the full total on every page', async () => {
    const all = await catalog.listExclusive(1, 1000);
    expect(names(all.items)).toEqual(['both', 'only']);
    const mine = all.items.map((m) => m.slug).filter((s) => s!.startsWith(tag));
    expect(mine).toEqual([`${tag}-only`, `${tag}-both`]);
    expect(all.items.every((m) => m.isExclusive)).toBe(true);
    expect(await catalog.listExclusive(2, 1)).toMatchObject({ total: all.total, page: 2, totalPages: all.total });
  });

  it('becomes an ordinary movie when KKPhim gets it, and keeps its link', async () => {
    const record = (await catalog.findBySlug(`${tag}-only`)) as MovieRecord;
    expect((await catalog.upsert({ ...record, provider: 'kkphim' })).id).toBe(ids.only);
    const row = await prisma.movie.findUnique({ where: { id: ids.only }, include: { exclusive: true } });
    expect(row).toMatchObject({ exclusiveOnly: false, exclusive: { isActive: true } });
  });

  it('creates a CMS-only movie', async () => {
    const id = await catalog.createExclusive({
      slug: `${tag}-new`, title: `${tag} new`, mediaType: 'movie', provider: 'cms', genres: [], countries: [], castNames: [], directors: [], cast: [],
      backdrops: [], posters: [],
    });
    expect(await prisma.movie.findUnique({ where: { id } })).toMatchObject({ exclusiveOnly: true, provider: 'cms', slug: `${tag}-new` });
  });
});
