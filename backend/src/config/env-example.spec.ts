import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(__dirname, '../..');
/** Set by the system, or by the one who starts a program. */
const NOT_OURS = new Set(['PATH', 'TZ', 'TMPDIR', 'ENV_FILE']);

/** Prisma fills missing names from `.env`: one that is left out here would run a local server with a real key. */
it('.env.example names every setting the code reads', () => {
  const read = readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .flatMap((file) => {
      const code = readFileSync(join(ROOT, 'src', file), 'utf8');
      return [
        ...code.matchAll(/process\.env\.([A-Z][A-Z0-9_]+)|\b(?:get|getOrThrow|read)(?:<\w+>)?\('([A-Z][A-Z0-9_]+)'/g),
      ];
    })
    .map((match) => match[1] ?? match[2]);
  const named = [...readFileSync(join(ROOT, '.env.example'), 'utf8').matchAll(/^([A-Z0-9_]+)=/gm)].map((m) => m[1]);
  expect(read.length).toBeGreaterThan(30);
  expect([...new Set(read)].filter((name) => !named.includes(name) && !NOT_OURS.has(name))).toEqual([]);
});
