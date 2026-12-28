import { applyAndLog } from './apply';
import { MovieRow } from './gaps';

const row = { id: 'm1', description: null, imdbId: null, genres: [] } as unknown as MovieRow;
const mkLog = () => {
  const e: any[] = [];
  return { e, log: { record: (x: any) => e.push(x) } as any };
};
const mkDb = (oldRow: Record<string, unknown> | null) => ({
  query: jest.fn(async () => ({ rows: oldRow ? [{ old: oldRow }] : [], rowCount: oldRow ? 1 : 0 })),
});

describe('applyAndLog', () => {
  it('logs only the columns the UPDATE really applied (a concurrent writer that filled one is not logged)', async () => {
    const { e, log } = mkLog();
    const db = mkDb({ o_description: 'someone wrote first', o_imdbId: null });
    const r = await applyAndLog(
      db as never,
      log,
      row,
      { patch: { description: 'D', imdbId: 'tt1' }, via: 'row' },
      false,
    );
    expect(r.applied).toEqual(['imdbId']);
    expect(e).toEqual([{ id: 'm1', column: 'imdbId', old: null, new: 'tt1', via: 'row' }]);
  });
  it('logs nothing when the row vanished', async () => {
    const { e, log } = mkLog();
    const r = await applyAndLog(mkDb(null) as never, log, row, { patch: { description: 'D' } }, false);
    expect(r.applied).toEqual([]);
    expect(e).toEqual([]);
  });
  it('dry-run logs every intended column and never touches the database', async () => {
    const { e, log } = mkLog();
    const db = mkDb({});
    const r = await applyAndLog(
      db as never,
      log,
      row,
      { patch: { description: 'D', genres: ['A'] }, via: 'name-search' },
      true,
    );
    expect(db.query).not.toHaveBeenCalled();
    expect(r.applied).toEqual(['description', 'genres']);
    expect(e.map((x) => [x.column, x.via])).toEqual([
      ['description', 'name-search'],
      ['genres', 'name-search'],
    ]);
  });
});
