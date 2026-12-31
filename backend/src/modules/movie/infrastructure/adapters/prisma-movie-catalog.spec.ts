import { PrismaMovieCatalogReader } from './prisma-movie-catalog.reader';
import { PrismaMovieCatalogWriter } from './prisma-movie-catalog.writer';
import { MovieRecord } from '../../domain';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';

const row = {
  id: 'm1',
  externalId: '99',
  slug: 's',
  title: 'T',
  mediaType: 'TV',
  genres: ['Hành Động', 'Hình Sự'],
  genreSlugs: ['hanh-dong', 'hinh-su'],
  countries: ['Hàn Quốc'],
  countrySlugs: ['han-quoc'],
  castNames: ['An'],
  directors: ['Bo'],
  kkType: 'series',
  year: 2024,
  status: 'ongoing',
  castDetails: [{ id: 5, name: 'An', originalName: 'An N', character: 'X', profileUrl: 'actors/5.webp', order: 2 }],
  provider: 'kkphim',
  syncedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  backdrops: [],
  posters: [],
  imdbId: null,
  description: null,
};

const mk = () => {
  const calls: any[] = [];
  const prisma: any = {
    // the page query returns the row with the window total; a plain count query returns { count }
    $queryRaw: jest.fn(async (sql: any) => {
      calls.push(sql);
      const t = sql.sql as string;
      return t.includes('OVER ()')
        ? [{ ...row, total: BigInt(45) }]
        : t.includes('AS count')
          ? [{ count: BigInt(45) }]
          : [row];
    }),
    movie: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(async () => ({})),
      update: jest.fn(async () => ({})),
      findMany: jest.fn(async () => []),
    },
    actor: { upsert: jest.fn((a: any) => ({ upsertArgs: a })) },
    $transaction: jest.fn(async (ops: any[]) => ops.map((_, i) => ({ id: `a${i}` }))),
  };
  return { reader: new PrismaMovieCatalogReader(prisma), writer: new PrismaMovieCatalogWriter(prisma), prisma, calls };
};

const record = (over: Partial<MovieRecord> = {}): MovieRecord => ({
  slug: 's',
  title: 'T',
  mediaType: 'tv',
  provider: 'kkphim',
  backdrops: [],
  posters: [],
  genres: [{ name: 'Hành Động', slug: 'hanh-dong' }],
  countries: [{ name: 'Hàn Quốc', slug: 'han-quoc' }],
  castNames: ['An'],
  directors: [],
  cast: [],
  ...over,
});

describe('PrismaMovieCatalogReader', () => {
  it('list maps rows and counts pages from the total', async () => {
    const { reader: cat } = mk();
    const r = await cat.list({ limit: 18, page: 2 });
    expect(r).toMatchObject({ total: 45, page: 2, totalPages: 3 });
    expect(r.items[0]).toMatchObject({ id: 'm1', mediaType: 'tv', cast: ['An'], country: ['Hàn Quốc'] });
  });

  it('list is ONE query: window total, card columns only', async () => {
    const { reader: cat, calls } = mk();
    await cat.list({ limit: 18, page: 2 });
    expect(calls).toHaveLength(1);
    const sql = calls[0].sql as string;
    expect(sql).toContain('count(*) OVER () AS "total"');
    expect(sql).toContain('"posterUrl"');
    for (const c of [
      '"description"',
      '"backdrops"',
      '"posters"',
      '"castNames"',
      '"directors"',
      '"trailerUrl"',
      '"imdbId"',
      '"streamUrl"',
    ]) {
      expect(sql).not.toContain(c);
    }
    expect(sql.replace(/\s+/g, ' ')).toContain('ORDER BY "modifiedAt" DESC NULLS LAST, "createdAt" DESC');
  });

  it('list falls back to a count query only for an empty page beyond the end', async () => {
    const { reader: cat, prisma } = mk();
    prisma.$queryRaw.mockReset();
    prisma.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([{ count: BigInt(45) }]);
    expect(await cat.list({ limit: 18, page: 9 })).toMatchObject({ items: [], total: 45, page: 9, totalPages: 3 });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
    // empty first page: total is 0 without a second query
    prisma.$queryRaw.mockReset();
    prisma.$queryRaw.mockResolvedValueOnce([]);
    expect(await cat.list({ limit: 18, page: 1 })).toMatchObject({ items: [], total: 0, totalPages: 1 });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('search uses the indexed public.f_unaccent wrapper', async () => {
    const { reader: cat, calls } = mk();
    await cat.list({ text: 'abc', page: 1, limit: 5 });
    const sql = calls[0].sql as string;
    expect(sql).toContain('public.f_unaccent(title) ILIKE public.f_unaccent(');
    expect(sql).toContain('public.f_unaccent("originalTitle")');
    expect(sql).not.toMatch(/(?<!f_)unaccent\(/);
  });

  it('list turns every filter into a SQL condition with bound values', async () => {
    const { reader: cat, calls } = mk();
    await cat.list({
      text: 'tham tu',
      genres: ['hanh-dong', 'hinh-su'],
      countries: ['han-quoc'],
      type: 'phim-bo',
      yearFrom: 2020,
      yearTo: 2024,
      languages: ['Thuyết Minh'],
      page: 3,
      limit: 10,
    });
    const sql = calls[0].sql as string;
    expect(sql).toContain('"genreSlugs" @>');
    expect(sql).toContain('"countrySlugs" &&');
    expect(sql).toContain(`"kkType" = 'series'`);
    expect(sql).toContain('year >=');
    expect(sql).toContain('year <=');
    expect(sql).toContain("public.f_unaccent(lang) ILIKE '%thuyet minh%'");
    expect(calls[0].values).toEqual(
      expect.arrayContaining([['hanh-dong', 'hinh-su'], ['han-quoc'], 2020, 2024, '%tham tu%', 10, 20]),
    );
  });

  it('list matches text literally and ignores an unknown type', async () => {
    const { reader: cat, calls } = mk();
    await cat.list({ text: '100%_x', type: 'phim-sap-chieu', page: 1, limit: 5 });
    expect(calls[0].values).toContain('%100\\%\\_x%');
    expect(calls[0].sql).not.toContain('kkType');
  });

  it('findByIds keeps the order of the ids and skips unknown ones', async () => {
    const { reader: cat, prisma } = mk();
    prisma.$queryRaw.mockResolvedValueOnce([
      { ...row, id: 'a' },
      { ...row, id: 'b' },
    ]);
    const r = await cat.findByIds(['b', 'zz', 'a']);
    expect(r.map((m) => m.id)).toEqual(['b', 'a']);
    expect(await cat.findByIds([])).toEqual([]);
  });

  it('find uses externalId for digits and slug otherwise', async () => {
    const { reader: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValue(row);
    expect(await cat.find('99')).toMatchObject({ id: 'm1' });
    expect(prisma.movie.findFirst).toHaveBeenLastCalledWith({
      where: { externalId: '99', slug: { not: null }, ...VISIBLE_MOVIE },
      select: expect.any(Object),
    });
    await cat.find('s');
    const call = prisma.movie.findFirst.mock.calls.at(-1)[0];
    expect(call.where).toEqual({ slug: 's', ...VISIBLE_MOVIE });
    // never loads the embedding vectors
    expect(call.select).toMatchObject({ id: true, description: true, backdrops: true });
    expect(Object.keys(call.select).some((k) => /embedding/i.test(k))).toBe(false);
    prisma.movie.findFirst.mockResolvedValue(null);
    expect(await cat.find('zzz')).toBeNull();
  });

  it('findById loads full columns of any provider and ignores blank input', async () => {
    const { reader: cat, prisma } = mk();
    prisma.movie.findUnique.mockResolvedValueOnce(row);
    expect(await cat.findById('m1')).toMatchObject({ id: 'm1' });
    const call = prisma.movie.findUnique.mock.calls[0][0];
    expect(call.where).toEqual({ id: 'm1', ...VISIBLE_MOVIE });
    expect(call.select).toMatchObject({ id: true, description: true, backdrops: true });
    prisma.movie.findUnique.mockResolvedValueOnce(null);
    expect(await cat.findById('zz')).toBeNull();
    prisma.movie.findUnique.mockClear();
    for (const v of ['', '  ', 'undefined', 'null']) expect(await cat.findById(v)).toBeNull();
    expect(prisma.movie.findUnique).not.toHaveBeenCalled();
  });

  it('findByExternalId matches any provider, slug or not, and ignores blank input', async () => {
    const { reader: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValueOnce(row);
    expect(await cat.findByExternalId('99')).toMatchObject({ id: 'm1' });
    expect(prisma.movie.findFirst.mock.calls[0][0].where).toEqual({ externalId: '99', ...VISIBLE_MOVIE });
    prisma.movie.findFirst.mockResolvedValueOnce(null);
    expect(await cat.findByExternalId('1')).toBeNull();
    prisma.movie.findFirst.mockClear();
    for (const v of ['', ' ', 'undefined', 'null']) expect(await cat.findByExternalId(v)).toBeNull();
    expect(prisma.movie.findFirst).not.toHaveBeenCalled();
  });

  it('listBilingualSlugs returns the slugs of bilingual movies, skipping null slugs', async () => {
    const { reader: cat, prisma } = mk();
    prisma.movie.findMany.mockResolvedValueOnce([{ slug: 'a' }, { slug: null }, { slug: 'b' }]);
    expect(await cat.listBilingualSlugs()).toEqual(['a', 'b']);
    expect(prisma.movie.findMany).toHaveBeenCalledWith({ where: { isBilingual: true }, select: { slug: true } });
  });

  it('findIdBySlug returns the id or null', async () => {
    const { reader: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValueOnce({ id: 'm1' });
    expect(await cat.findIdBySlug('s')).toBe('m1');
    prisma.movie.findFirst.mockResolvedValueOnce(null);
    expect(await cat.findIdBySlug('x')).toBeNull();
  });

  it('getCast returns stored details, falls back to names, [] when unknown', async () => {
    const { reader: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValueOnce(row);
    expect(await cat.getCast('s')).toEqual([
      { id: 5, name: 'An', originalName: 'An N', character: 'X', profileUrl: 'actors/5.webp', order: 2 },
    ]);
    prisma.movie.findFirst.mockResolvedValueOnce({ castDetails: null, castNames: ['An', 'Bo'] });
    expect(await cat.getCast('s')).toEqual([
      { id: 0, name: 'An', originalName: 'An', character: 'Actor', profileUrl: null, order: 0 },
      { id: 1, name: 'Bo', originalName: 'Bo', character: 'Actor', profileUrl: null, order: 1 },
    ]);
    prisma.movie.findFirst.mockResolvedValueOnce(null);
    expect(await cat.getCast('x')).toEqual([]);
  });
});

describe('PrismaMovieCatalogWriter', () => {
  it('findBySlug maps a row to a record', async () => {
    const { writer: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValue(row);
    const r = await cat.findBySlug('s');
    expect(r).toMatchObject({
      id: 'm1',
      slug: 's',
      tmdbId: '99',
      kind: 'series',
      mediaType: 'tv',
      year: 2024,
      status: 'ongoing',
      syncedAt: null,
      genres: [
        { name: 'Hành Động', slug: 'hanh-dong' },
        { name: 'Hình Sự', slug: 'hinh-su' },
      ],
      countries: [{ name: 'Hàn Quốc', slug: 'han-quoc' }],
      cast: [{ id: 5, name: 'An', order: 2 }],
    });
    expect(r!.imdbId).toBeUndefined();
    expect(r!.description).toBeUndefined();
    prisma.movie.findFirst.mockResolvedValue(null);
    expect(await cat.findBySlug('x')).toBeNull();
  });

  it('upsert creates with a new uuid and maps columns', async () => {
    const { writer: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValue(null);
    const at = new Date();
    const res = await cat.upsert(
      record({
        tmdbId: '7',
        kind: 'series',
        year: 2024,
        mediaType: 'tv',
        syncedAt: at,
        cast: [{ id: 1, name: 'A', originalName: 'A', character: 'c', profileUrl: null, order: 0, actorName: null }],
      }),
    );
    expect(res).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), created: true });
    const data = prisma.movie.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      id: res.id,
      slug: 's',
      mediaType: 'TV',
      externalId: '7',
      kkType: 'series',
      year: 2024,
      syncedAt: at,
      genres: ['Hành Động'],
      genreSlugs: ['hanh-dong'],
      countries: ['Hàn Quốc'],
      countrySlugs: ['han-quoc'],
      castNames: ['An'],
      castDetails: [{ id: 1, name: 'A', originalName: 'A', character: 'c', profileUrl: null, order: 0 }],
    });
  });

  it('upsert updates by slug and leaves undefined fields out', async () => {
    const { writer: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValue({ id: 'm1' });
    const res = await cat.upsert(record());
    expect(res).toEqual({ id: 'm1', created: false });
    expect(prisma.movie.create).not.toHaveBeenCalled();
    const call = prisma.movie.update.mock.calls[0][0];
    expect(call.where).toEqual({ id: 'm1' });
    for (const k of [
      'description',
      'rating',
      'imdbId',
      'externalId',
      'syncedAt',
      'kkType',
      'year',
      'castDetails',
      'posterUrl',
    ]) {
      expect(call.data).not.toHaveProperty(k);
    }
    expect(call.data.genres).toEqual(['Hành Động']);
    expect(call.data.directors).toEqual([]);
  });

  it('upsert links actors that have an actorName', async () => {
    const { writer: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValue({ id: 'm1' });
    await cat.upsert(
      record({
        cast: [
          {
            id: 1,
            name: 'A',
            originalName: 'A',
            character: '',
            profileUrl: 'actors/1.webp',
            order: 0,
            actorName: 'Alice',
          },
          { id: 2, name: 'B', originalName: 'B', character: '', profileUrl: null, order: 1, actorName: 'Bob' },
          { id: 3, name: 'C', originalName: 'C', character: '', profileUrl: null, order: 2, actorName: null },
        ],
      }),
    );
    const [a1, a2] = prisma.actor.upsert.mock.calls.map((c: any) => c[0]);
    expect(prisma.actor.upsert).toHaveBeenCalledTimes(2);
    expect(a1).toMatchObject({
      where: { externalId: '1' },
      update: { name: 'Alice', profileUrl: 'actors/1.webp' },
      create: { externalId: '1', name: 'Alice', profileUrl: 'actors/1.webp', alternativeNames: [] },
    });
    expect(a2.update).toEqual({ name: 'Bob' });
    expect(prisma.movie.update).toHaveBeenLastCalledWith({
      where: { id: 'm1' },
      data: { actors: { set: [{ id: 'a0' }, { id: 'a1' }] } },
    });
    // actorName never reaches the stored JSON
    expect(JSON.stringify(prisma.movie.update.mock.calls[0][0].data.castDetails)).not.toContain('actorName');
  });

  it('a failing actor link does not fail the upsert', async () => {
    const { writer: cat, prisma } = mk();
    prisma.movie.findFirst.mockResolvedValue({ id: 'm1' });
    prisma.$transaction.mockRejectedValue(new Error('boom'));
    const res = await cat.upsert(
      record({
        cast: [{ id: 1, name: 'A', originalName: 'A', character: '', profileUrl: null, order: 0, actorName: 'Alice' }],
      }),
    );
    expect(res).toEqual({ id: 'm1', created: false });
  });

  it('findUnsynced, markSynced, assignSlug', async () => {
    const { writer: cat, prisma } = mk();
    prisma.movie.findMany.mockResolvedValue([{ id: 'a', slug: 'sa' }]);
    expect(await cat.findUnsynced(5)).toEqual([{ id: 'a', slug: 'sa' }]);
    expect(prisma.movie.findMany).toHaveBeenCalledWith({
      where: { provider: 'kkphim', slug: { not: null }, syncedAt: null, exclusive: { is: null } },
      orderBy: { modifiedAt: { sort: 'desc', nulls: 'last' } },
      take: 5,
      select: { id: true, slug: true },
    });
    const at = new Date();
    await cat.markSynced('a', at);
    expect(prisma.movie.update).toHaveBeenLastCalledWith({ where: { id: 'a' }, data: { syncedAt: at } });
    await cat.markSynced('b');
    expect(prisma.movie.update.mock.calls.at(-1)[0].data.syncedAt).toBeInstanceOf(Date);
    await cat.assignSlug('a', 'new-slug');
    expect(prisma.movie.update.mock.calls.at(-1)[0]).toMatchObject({ where: { id: 'a' }, data: { slug: 'new-slug' } });
  });
});
