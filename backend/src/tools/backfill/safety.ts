/**
 * A scratch/local database must never be combined with real B2 credentials: the run would write images to the shared
 * bucket while its database rows go nowhere. Dry-run never writes, so it is always allowed.
 */
export function assertSafeTargets(t: {
  mode: 'audit' | 'dry-run' | 'apply';
  dbIsLocal: boolean;
  phases: Set<1 | 2 | 3>;
  b2Configured: boolean;
}): void {
  if (t.mode === 'apply' && t.dbIsLocal && t.phases.has(2) && t.b2Configured) {
    throw new Error(
      'Refusing --apply with phase 2 on a local database while B2 credentials are set: it would upload images to the real bucket. Unset B2_* or use --phase 1,3 / --dry-run.',
    );
  }
}
