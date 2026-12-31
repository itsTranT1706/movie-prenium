import { PrismaClient } from '@prisma/client';
import { freshDatabase } from '../../../../../test/support/fresh-database';
import { MovieRecord } from '../../domain';
import { PrismaMovieCatalogReader } from './prisma-movie-catalog.reader';
import { PrismaMovieCatalogWriter } from './prisma-movie-catalog.writer';

describe('exclusive movies in the catalog', () => {
  const prisma = new PrismaClient();
  const catalog = new PrismaMovieCatalogReader(prisma as any);
  const writer = new PrismaMovieCatalogWriter(prisma as any);
  const tag = `zz${Date.now()}`;
  const base = {
    genres: ['Hành Động'],
    genreSlugs: [tag],
    countries: [],
    backdrops: [],
    posters: [],
    viewCount: 2_000_000_000,
  };
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    await freshDatabase();
    const add = async (name: string, exclusiveOnly: boolean, active: boolean | null) => {
      const m = await prisma.movie.create({
        data: {
          ...base,
          title: `${tag} ${name}`,
          slug: `${tag}-${name}`,
          exclusiveOnly,
          provider: exclusiveOnly ? 'cms' : 'kkphim',
          castNames: ['An'],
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

  const names = (movies: { slug?: string }[]) =>
    movies
      .map((m) => m.slug!.replace(`${tag}-`, ''))
      .filter((n) => n in ids)
      .sort();

  it('keeps a CMS-only movie out of browse lists, and marks the ones we host', async () => {
    const page = await catalog.list({ genres: [tag], page: 1, limit: 50 });
    expect(names(page.items)).toEqual(['both', 'plain']);
    expect(page.total).toBe(2);
    expect(page.items.map((m) => [m.slug!.replace(`${tag}-`, ''), m.isExclusive]).sort()).toEqual([
      ['both', true],
      ['plain', false],
    ]);
  });

  it('finds it by text while its link is active, each movie once', async () => {
    expect(names((await catalog.list({ text: tag, page: 1, limit: 50 })).items)).toEqual(['both', 'only', 'plain']);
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

  it.each(['only', 'both', 'off'])('changes nothing of a movie we host (%s) when KKPhim has it', async (name) => {
    const before = await prisma.movie.findUnique({ where: { id: ids[name] } });
    const record = (await writer.findBySlug(`${tag}-${name}`)) as MovieRecord;
    const theirs = { ...record, provider: 'kkphim', title: 'Theirs', lang: 'Vietsub', castNames: ['Bo'] };
    expect(await writer.upsert(theirs)).toEqual({ id: ids[name], created: false });
    expect(await prisma.movie.findUnique({ where: { id: ids[name] } })).toEqual(before);
  });

  it('becomes an ordinary movie when KKPhim gets it and we no longer host it', async () => {
    const record = (await writer.findBySlug(`${tag}-unlinked`)) as MovieRecord;
    expect((await writer.upsert({ ...record, provider: 'kkphim' })).id).toBe(ids.unlinked);
    expect(await prisma.movie.findUnique({ where: { id: ids.unlinked } })).toMatchObject({ exclusiveOnly: false });
  });

  it('knows a movie we host by its slug, or by its TMDB title and year', async () => {
    await prisma.movie.update({ where: { id: ids.only }, data: { externalId: tag, mediaType: 'TV', year: 2026 } });
    const same = { slug: `${tag}-other`, tmdbId: tag, mediaType: 'tv' as const, year: 2026 };
    expect(await writer.findHosted({ slug: `${tag}-only` })).toBe(ids.only);
    expect(await writer.findHosted({ slug: `${tag}-plain` })).toBeNull();
    expect(await writer.findHosted(same)).toBe(ids.only);
    expect(await writer.findHosted({ ...same, year: 2027 })).toBeNull();
    expect(await writer.findHosted({ ...same, mediaType: 'movie' })).toBeNull();
  });

  it('never picks a movie we host for the full ingest', async () => {
    const waiting = await writer.findUnsynced(1000);
    expect(waiting.map((m) => m.id)).toContain(ids.plain);
    expect(waiting.map((m) => m.id)).not.toContain(ids.both);
  });

  it('creates a CMS-only movie', async () => {
    const id = await writer.createExclusive({
      slug: `${tag}-new`,
      title: `${tag} new`,
      mediaType: 'movie',
      provider: 'cms',
      genres: [],
      countries: [],
      castNames: [],
      directors: [],
      cast: [],
      backdrops: [],
      posters: [],
    });
    expect(await prisma.movie.findUnique({ where: { id } })).toMatchObject({
      exclusiveOnly: true,
      provider: 'cms',
      slug: `${tag}-new`,
    });
  });
});
