import { applyPatch, selectCandidates, Queryable } from './db';

const fake = (rows: any[] = [], rowCount = 1) => {
  const calls: { sql: string; params: unknown[] }[] = [];
  const db: Queryable = { query: async (sql, params = []) => { calls.push({ sql, params }); return { rows, rowCount }; } };
  return { db, calls };
};

describe('selectCandidates', () => {
  it('pages by id and only returns rows that still have a gap', async () => {
    const { db, calls } = fake([{ id: 'b', slug: 's', mediaType: 'MOVIE' }]);
    const rows = await selectCandidates(db, 'a', 50);
    expect(calls[0].sql).toMatch(/WHERE id > \$1 AND \(/);
    expect(calls[0].sql).toMatch(/ORDER BY id LIMIT \$2/);
    expect(calls[0].params).toEqual(['a', 50]);
    expect(rows[0].id).toBe('b');
  });
});

describe('applyPatch', () => {
  it('guards every column with its gap predicate and never touches updatedAt', async () => {
    const { db, calls } = fake([{ description: null, imdbId: null }]);
    await applyPatch(db, 'm1', { description: 'D', imdbId: 'tt1', genres: ['A'] });
    const sql = calls[0].sql;
    expect(sql).toMatch(/"description" = CASE WHEN .*"description" IS NULL.* THEN \$1 ELSE "description" END/s);
    expect(sql).toMatch(/"genres" = CASE WHEN .*cardinality\("genres"\) = 0.* THEN \$3::text\[\] ELSE "genres" END/s);
    expect(sql).not.toMatch(/updatedAt/);
    expect(sql).toMatch(/WHERE id = \$4/);
    expect(calls[0].params).toEqual(['D', 'tt1', ['A'], 'm1']);
  });
  it('reports only the columns that were really gaps (concurrent writer wins)', async () => {
    const { db } = fake([{ description: 'someone wrote this first', imdbId: null }]);
    const r = await applyPatch(db, 'm1', { description: 'D', imdbId: 'tt1' });
    expect(r.applied).toEqual(['imdbId']);
  });
  it('is a no-op for an empty patch', async () => {
    const { db, calls } = fake();
    expect(await applyPatch(db, 'm1', {})).toEqual({ applied: [] });
    expect(calls).toHaveLength(0);
  });
});
