import { ErrorWindow } from './errors';

describe('ErrorWindow (circuit breaker)', () => {
  it('trips when too many of the recent results are errors', () => {
    const w = new ErrorWindow(10, 4);
    for (let i = 0; i < 6; i++) expect(w.record(true)).toBe(false);
    for (let i = 0; i < 3; i++) expect(w.record(false)).toBe(false);
    expect(w.record(false)).toBe(true);
  });
  it('forgets old results so isolated errors never trip it', () => {
    const w = new ErrorWindow(5, 3);
    for (let i = 0; i < 100; i++) expect(w.record(i % 4 !== 0)).toBe(false);
  });
  it('does not trip on a window that is not full yet', () => {
    const w = new ErrorWindow(10, 4);
    expect(w.record(false)).toBe(false);
    expect(w.record(false)).toBe(false);
    expect(w.record(false)).toBe(false);
  });
});
