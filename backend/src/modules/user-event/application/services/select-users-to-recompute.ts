/**
 * Users whose embedding is stale: they have events newer than the last time *they* were processed.
 * (The old check compared against the newest event of ANY user, so one active user made everyone recompute.)
 */
export function selectUsersToRecompute(
  latestEventByUser: ReadonlyMap<string, Date>,
  users: ReadonlyArray<{ id: string; lastEventProcessedAt: Date | null }>,
): string[] {
  return users
    .filter((u) => {
      const latest = latestEventByUser.get(u.id);
      if (!latest) return false; // no events, nothing to compute
      return !u.lastEventProcessedAt || u.lastEventProcessedAt < latest;
    })
    .map((u) => u.id);
}
