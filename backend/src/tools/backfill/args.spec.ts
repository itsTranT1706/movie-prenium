import { parseArgs } from './args';

describe('parseArgs', () => {
  it('requires exactly one mode', () => {
    expect(() => parseArgs([])).toThrow(/--audit|--dry-run|--apply/);
    expect(() => parseArgs(['--apply', '--dry-run'])).toThrow(/only one of/);
  });
  it('defaults are safe', () => {
    const o = parseArgs(['--dry-run']);
    expect(o).toMatchObject({ mode: 'dry-run', concurrency: 4, backdrops: 3, posters: 0, resume: false });
    expect([...o.phases].sort()).toEqual([1, 2, 3]);
    expect(o.limit).toBe(Infinity);
  });
  it('parses values', () => {
    const o = parseArgs([
      '--apply',
      '--limit',
      '50',
      '--phase',
      '1,2',
      '--concurrency',
      '8',
      '--backdrops',
      '5',
      '--posters',
      '2',
      '--out',
      '/tmp/x',
      '--resume',
    ]);
    expect(o).toMatchObject({
      mode: 'apply',
      limit: 50,
      concurrency: 8,
      backdrops: 5,
      posters: 2,
      out: '/tmp/x',
      resume: true,
    });
    expect([...o.phases].sort()).toEqual([1, 2]);
  });
  it('rejects bad numbers and phases', () => {
    expect(() => parseArgs(['--apply', '--limit', 'x'])).toThrow(/limit/);
    expect(() => parseArgs(['--apply', '--phase', '4'])).toThrow(/phase/);
    expect(() => parseArgs(['--apply', '--concurrency', '0'])).toThrow(/concurrency/);
  });
  it('parses --retry-failed (off by default)', () => {
    expect(parseArgs(['--apply']).retryFailed).toBe(false);
    expect(parseArgs(['--apply', '--retry-failed']).retryFailed).toBe(true);
  });
});
