import { execFileSync } from 'child_process';
import { join } from 'path';
import { Client } from 'pg';

const ROOT = join(__dirname, '../..');

/** Postgres from docker/compose.local.yml. Tests refuse any host that is not this machine. */
export const LOCAL_PG = process.env.TEST_PG_SERVER ?? 'postgresql://phephim:phephim@127.0.0.1:55499';

if (!/@(127\.0\.0\.1|localhost):/.test(LOCAL_PG)) {
  throw new Error('Database tests only run against a local Postgres');
}

export const databaseUrl = (name: string) => `${LOCAL_PG}/${name}`;

export async function query<T extends object>(database: string, sql: string): Promise<T[]> {
  const client = new Client({ connectionString: databaseUrl(database) });
  await client.connect();
  try {
    return (await client.query<T>(sql)).rows;
  } finally {
    await client.end();
  }
}

export async function recreateDatabase(name: string): Promise<string> {
  await query('postgres', `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await query('postgres', `CREATE DATABASE "${name}"`);
  return databaseUrl(name);
}

/** Runs the Prisma CLI against [database]; the environment never carries the real DATABASE_URL. */
export function prisma(database: string, ...args: string[]): string {
  return execFileSync(join(ROOT, 'node_modules/.bin/prisma'), args, {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: databaseUrl(database) },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export const migrate = (database: string) => prisma(database, 'migrate', 'deploy');

/** SQL that would still be needed to turn [database] into the Prisma schema. Empty when they match. */
export function driftFromSchema(database: string): string {
  return prisma(
    database,
    'migrate',
    'diff',
    '--from-url',
    databaseUrl(database),
    '--to-schema-datamodel',
    'prisma/schema',
    '--script',
  );
}
