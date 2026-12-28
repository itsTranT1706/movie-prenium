import { assertSafeTargets } from './safety';

describe('assertSafeTargets', () => {
  const p = (...n: (1 | 2 | 3)[]) => new Set(n);
  it('refuses to upload to B2 from a run that writes to a local/scratch database', () => {
    expect(() => assertSafeTargets({ mode: 'apply', dbIsLocal: true, phases: p(1, 2, 3), b2Configured: true })).toThrow(
      /B2/,
    );
  });
  it('allows a local database when no image upload can happen (phases without 2) or B2 is not configured', () => {
    expect(() =>
      assertSafeTargets({ mode: 'apply', dbIsLocal: true, phases: p(1, 3), b2Configured: true }),
    ).not.toThrow();
    expect(() =>
      assertSafeTargets({ mode: 'apply', dbIsLocal: true, phases: p(2), b2Configured: false }),
    ).not.toThrow();
  });
  it('never blocks dry-run or a remote database', () => {
    expect(() =>
      assertSafeTargets({ mode: 'dry-run', dbIsLocal: true, phases: p(1, 2, 3), b2Configured: true }),
    ).not.toThrow();
    expect(() =>
      assertSafeTargets({ mode: 'apply', dbIsLocal: false, phases: p(1, 2, 3), b2Configured: true }),
    ).not.toThrow();
  });
});
