import { readFileSync } from 'fs';
import { parseEnv } from 'util';

type Settings = Record<string, string | undefined>;

/** What a server writes to. */
const CONNECTIONS = ['DATABASE_URL', 'UPSTASH_REDIS_REST_URL', 'QDRANT_URL', 'B2_ENDPOINT'];
const THIS_MACHINE = new Set(['localhost', '127.0.0.1', '[::1]']);

const read = (file: string): Settings => parseEnv(readFileSync(file, 'utf8'));

function isElsewhere(address: string | undefined): boolean {
  if (!address) return false;
  return !URL.canParse(address) || !THIS_MACHINE.has(new URL(address).hostname);
}

/**
 * Stops `npm run start:local` when it is about to work on live data. Prisma loads `.env` by itself, so one forgotten name
 * is enough to connect a server on a laptop to the real database. Never prints a value.
 */
export function assertLocalSettings(
  env: Settings = process.env,
  file: Settings = env.ENV_FILE ? read(env.ENV_FILE) : {},
  example: Settings = env.ENV_FILE ? read('.env.example') : {},
): void {
  if (!env.ENV_FILE) return;
  const problems = [
    ...CONNECTIONS.filter((name) => isElsewhere(env[name])).map((name) => `${name} leads to another machine`),
    ...Object.keys(example)
      .filter((name) => !(name in file))
      .map((name) => `${name} is missing in ${env.ENV_FILE}; keep the line, empty if need be`),
  ];
  if (problems.length) throw new Error(`Not starting on live services:\n- ${problems.join('\n- ')}`);
}
