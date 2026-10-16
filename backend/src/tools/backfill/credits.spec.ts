import { linkCredits, Queryable } from './db';

const mkDb = (existing: { actors: number; companies: number }) => {
  const calls: { sql: string; params: unknown[] }[] = [];
  const db: Queryable = { query: async (sql, params = []) => {
    calls.push({ sql, params });
    if (/SELECT count\(\*\).*_ActorToMovie/s.test(sql)) return { rows: [{ n: existing.actors }], rowCount: 1 };
    if (/SELECT count\(\*\).*_MovieToProductionCompany/s.test(sql)) return { rows: [{ n: existing.companies }], rowCount: 1 };
    if (/INSERT INTO public\.(actors|production_companies)/.test(sql)) return { rows: [{ id: `id-${calls.length}` }], rowCount: 1 };
    return { rows: [], rowCount: 1 };
  } };
  return { db, calls };
};
const credits = { cast: [{ id: 1, name: 'A', profile_path: '/a.jpg', known_for_department: 'Acting', order: 0 }, { id: 2, name: 'B', order: 1 }, { id: 3, name: 'C', order: 2 }] };
const companies = [{ id: 9, name: 'Co', logo_path: '/c.png', origin_country: 'US' }];

describe('linkCredits', () => {
  it('links cast (capped, ordered) and companies when none exist', async () => {
    const { db, calls } = mkDb({ actors: 0, companies: 0 });
    expect(await linkCredits(db, 'm1', credits, companies, { maxCast: 2 })).toEqual({ actors: 2, companies: 1 });
    const actorInserts = calls.filter((c) => /INSERT INTO public\.actors/.test(c.sql));
    expect(actorInserts).toHaveLength(2);
    expect(actorInserts[0].params).toContain('1');
    expect(calls.filter((c) => /_ActorToMovie/.test(c.sql) && /INSERT/.test(c.sql))).toHaveLength(2);
  });
  it('does nothing for a movie that already has links', async () => {
    const { db, calls } = mkDb({ actors: 5, companies: 2 });
    expect(await linkCredits(db, 'm1', credits, companies)).toEqual({ actors: 0, companies: 0 });
    expect(calls.some((c) => /INSERT/.test(c.sql))).toBe(false);
  });
  it('tolerates missing credits/companies', async () => {
    const { db } = mkDb({ actors: 0, companies: 0 });
    expect(await linkCredits(db, 'm1', undefined, undefined)).toEqual({ actors: 0, companies: 0 });
  });
});
