import { selectUsersToRecompute } from './select-users-to-recompute';

const d = (s: string) => new Date(s);

describe('selectUsersToRecompute', () => {
  const latest = new Map([
    ['active', d('2026-10-15T10:00:00Z')],
    ['quiet', d('2026-10-01T10:00:00Z')],
    ['never', d('2026-10-10T10:00:00Z')],
  ]);

  it('only picks users with events newer than their own last run', () => {
    const users = [
      { id: 'active', lastEventProcessedAt: d('2026-10-15T09:00:00Z') }, // new event since -> recompute
      { id: 'quiet', lastEventProcessedAt: d('2026-10-05T00:00:00Z') }, // nothing new for THEM -> skip
      { id: 'never', lastEventProcessedAt: null }, // never processed -> recompute
    ];
    expect(selectUsersToRecompute(latest, users)).toEqual(['active', 'never']);
  });

  it('skips users without events', () => {
    expect(selectUsersToRecompute(latest, [{ id: 'ghost', lastEventProcessedAt: null }])).toEqual([]);
  });
});
