import { linkCredits, Queryable } from './db';

const mkImages = (fail: string[] = []) => ({
  upload: jest.fn(async (key: string, _src: string) => (fail.includes(key) ? null : key)),
});

const mkDb = (rowsFor: { actor?: any[]; company?: any[] } = {}) => {
  const calls: { sql: string; params: any[] }[] = [];
  const db: Queryable = {
    query: async (sql, params = []) => {
      calls.push({ sql, params: params as any[] });
      if (/_ActorToMovie/.test(sql)) return { rows: rowsFor.actor ?? [], rowCount: (rowsFor.actor ?? []).length };
      if (/_MovieToProductionCompany/.test(sql))
        return { rows: rowsFor.company ?? [], rowCount: (rowsFor.company ?? []).length };
      return { rows: [], rowCount: 0 };
    },
  };
  return { db, calls };
};
const cast = [
  { id: 1, name: 'Tom Hanks', profile_path: '/a.jpg', known_for_department: 'Acting', order: 0 },
  { id: 2, name: 'Nguyễn Văn A', order: 1 },
  { id: 3, name: '張三', original_name: '張三', order: 2 },
  { id: 4, name: '山田太郎', original_name: 'Taro Yamada', order: 3 },
  { id: 1, name: 'Tom Hanks', order: 4 },
  { id: 5, name: 'Late One', order: 99 },
];

describe('linkCredits', () => {
  it('sends one atomic statement per table with only valid-Latin, de-duplicated, ordered cast', async () => {
    const { db, calls } = mkDb({
      actor: [
        { A: 'a1', B: 'm1' },
        { A: 'a2', B: 'm1' },
      ],
      company: [{ A: 'm1', B: 'c1' }],
    });
    const images = mkImages(['actors/2.webp']);
    const r = await linkCredits(
      db,
      'm1',
      { cast },
      [{ id: 9, name: 'Co', logo_path: '/c.png', origin_country: 'US' }],
      images,
      { maxCast: 4 },
    );
    const actorCalls = calls.filter((c) => /_ActorToMovie/.test(c.sql));
    expect(actorCalls).toHaveLength(1);
    expect(actorCalls[0].sql).toMatch(/NOT EXISTS/);
    const [gids, ext, names] = actorCalls[0].params;
    expect(ext).toEqual(['1', '2', '4']); // 3 has no Latin name; 1 is not repeated; cap applied before dedupe/filter order
    expect(names).toEqual(['Tom Hanks', 'Nguyễn Văn A', 'Taro Yamada']);
    expect(gids).toHaveLength(3);
    // images are re-hosted: DB gets our B2 key (null when that upload failed or there is no photo), never a TMDB link
    expect(actorCalls[0].params[3]).toEqual(['actors/1.webp', null, null]);
    expect(images.upload).toHaveBeenCalledWith('actors/1.webp', 'https://image.tmdb.org/t/p/w185/a.jpg');
    const companyCall = calls.find((c) => /_MovieToProductionCompany/.test(c.sql))!;
    expect(companyCall.params[3]).toEqual(['companies/9.webp']);
    expect(JSON.stringify(calls.map((c) => c.params))).not.toContain('image.tmdb.org');
    expect(r.actors).toBe(2);
    expect(r.companies).toBe(1);
    expect(r.links).toEqual([
      { kind: 'actor', a: 'a1', b: 'm1' },
      { kind: 'actor', a: 'a2', b: 'm1' },
      { kind: 'company', a: 'm1', b: 'c1' },
    ]);
  });
  it('skips the database entirely when there is nothing to link', async () => {
    const { db, calls } = mkDb();
    expect(await linkCredits(db, 'm1', undefined, undefined, mkImages())).toEqual({
      actors: 0,
      companies: 0,
      links: [],
    });
    expect(await linkCredits(db, 'm1', { cast: [{ id: 3, name: '張三' }] }, [], mkImages())).toEqual({
      actors: 0,
      companies: 0,
      links: [],
    });
    expect(calls).toHaveLength(0);
  });
});
