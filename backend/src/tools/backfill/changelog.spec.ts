import { mkdtempSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ChangeLog, readChangeLog, rollbackStatements } from './changelog';

describe('ChangeLog', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bf-')), 'sub', 'changes.jsonl');
  it('appends JSONL and reads it back', () => {
    const log = new ChangeLog(file);
    log.record({ id: 'a', column: 'imdbId', old: null, new: 'tt1', via: 'name-search' });
    log.record({ id: 'b', column: 'genres', old: [], new: ['X'] });
    expect(readFileSync(file, 'utf8').trim().split('\n')).toHaveLength(2);
    const back = readChangeLog(file);
    expect(back.map((e) => e.id)).toEqual(['a', 'b']);
    expect(back[0].via).toBe('name-search');
  });
});

describe('rollbackStatements', () => {
  it('reverses newest-first and guards on the value we wrote', () => {
    const s = rollbackStatements([
      { id: 'a', column: 'imdbId', old: null, new: 'tt1', at: '1' },
      { id: 'b', column: 'genres', old: [], new: ['X'], at: '2' },
    ]);
    expect(s[0].sql).toBe('UPDATE public.movies SET "genres" = $1 WHERE id = $2 AND "genres" IS NOT DISTINCT FROM $3');
    expect(s[0].params).toEqual([[], 'b', ['X']]);
    expect(s[1].params).toEqual([null, 'a', 'tt1']);
  });
  it('rolls back actor/company links by deleting exactly the inserted pair', () => {
    const s = rollbackStatements([
      { id: 'm1', column: 'link:actor', old: null, new: { a: 'a1', b: 'm1' }, at: '1' },
      { id: 'm1', column: 'link:company', old: null, new: { a: 'm1', b: 'c1' }, at: '2' },
    ]);
    expect(s[0]).toEqual({
      sql: 'DELETE FROM public."_MovieToProductionCompany" WHERE "A" = $1 AND "B" = $2',
      params: ['m1', 'c1'],
    });
    expect(s[1]).toEqual({
      sql: 'DELETE FROM public."_ActorToMovie" WHERE "A" = $1 AND "B" = $2',
      params: ['a1', 'm1'],
    });
  });
  it('refuses unknown columns (no SQL injection through a doctored log)', () => {
    expect(() =>
      rollbackStatements([{ id: 'a', column: 'id"; DROP TABLE movies;--', old: 1, new: 2, at: '1' }]),
    ).toThrow(/column/);
  });
});
