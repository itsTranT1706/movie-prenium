export interface Options {
  mode: 'audit' | 'dry-run' | 'apply';
  limit: number;
  phases: Set<1 | 2 | 3>;
  concurrency: number;
  backdrops: number;
  posters: number;
  out: string;
  resume: boolean;
  retryFailed: boolean;
}

export function parseArgs(argv: string[]): Options {
  const has = (f: string) => argv.includes(f);
  const val = (f: string) => {
    const i = argv.indexOf(f);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const modes = (['--audit', '--dry-run', '--apply'] as const).filter(has);
  if (modes.length === 0) throw new Error('Specify one of --audit | --dry-run | --apply');
  if (modes.length > 1) throw new Error('Specify only one of --audit | --dry-run | --apply');
  const int = (name: string, def: number, min: number) => {
    const v = val(`--${name}`);
    if (v === undefined) return def;
    const n = Number(v);
    if (!Number.isInteger(n) || n < min) throw new Error(`Invalid --${name}: ${v}`);
    return n;
  };
  const phases = new Set<1 | 2 | 3>();
  for (const p of (val('--phase') ?? '1,2,3').split(',')) {
    if (!['1', '2', '3'].includes(p.trim())) throw new Error(`Invalid --phase: ${p}`);
    phases.add(Number(p) as 1 | 2 | 3);
  }
  return {
    mode: modes[0].slice(2) as Options['mode'],
    limit: val('--limit') === undefined ? Infinity : int('limit', 0, 1),
    phases,
    concurrency: int('concurrency', 4, 1),
    backdrops: int('backdrops', 3, 0),
    posters: int('posters', 0, 0),
    out: val('--out') ?? './backfill-out',
    resume: has('--resume'),
    retryFailed: has('--retry-failed'),
  };
}
