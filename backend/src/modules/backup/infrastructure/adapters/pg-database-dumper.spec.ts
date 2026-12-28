import { execFileSync } from 'child_process';
import { chmodSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { delimiter, join } from 'path';
import { PgDatabaseDumper } from './pg-database-dumper';

/** Stands in for the real pg_dump, found first on the PATH. */
describe('PgDatabaseDumper', () => {
  const env = { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR };
  let bin: string;
  let temp: string;
  const pgDump = (script: string) => {
    writeFileSync(join(bin, 'pg_dump'), `#!/bin/sh\n${script}\n`);
    chmodSync(join(bin, 'pg_dump'), 0o755);
  };
  const dumper = (values: Record<string, string> = {}) => {
    const config: Record<string, string | undefined> = {
      BACKUP_ENCRYPTION_KEY: 'khoa-test',
      DATABASE_URL: 'postgresql://bob:p%40ss@db.test:6543/phim?sslmode=require',
      ...values,
    };
    return new PgDatabaseDumper({ get: (k: string) => config[k], getOrThrow: (k: string) => config[k] } as any);
  };

  beforeEach(() => {
    bin = mkdtempSync(join(tmpdir(), 'bin-'));
    temp = mkdtempSync(join(tmpdir(), 'tmp-'));
    process.env.PATH = bin + delimiter + env.PATH;
    process.env.TMPDIR = temp;
  });
  afterEach(() => {
    Object.assign(process.env, env);
    for (const folder of [bin, temp]) rmSync(folder, { recursive: true, force: true });
  });

  it('makes a file that openssl and gunzip turn back into the dump', async () => {
    pgDump('echo "$PGUSER:$PGPASSWORD@$PGHOST:$PGPORT/$PGDATABASE $PGSSLMODE $*"');
    const archive = await dumper().dump('x.sql.gz.enc');
    const data = await archive.read(0, archive.size);
    const opened = execFileSync(
      'sh',
      ['-c', 'openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:KEY | gunzip'],
      { input: data, env: { ...process.env, KEY: 'khoa-test' } },
    ).toString();
    expect(opened).toMatch(/^bob:p@ss@db\.test:6543\/phim require --no-owner .*refresh_tokens\n$/);
    expect(data.includes('bob')).toBe(false);
    await archive.discard();
    expect(readdirSync(temp)).toEqual([]);
  });

  it.each([
    ['breaks off', 'echo "-- half a dump"; echo "connection lost" >&2; exit 1', /ended with 1: connection lost/],
    ['cannot even start', 'exit 127', /ended with 127/],
  ])('fails and leaves nothing behind when pg_dump %s', async (_name, script, message) => {
    pgDump(script);
    await expect(dumper().dump('x')).rejects.toThrow(message);
    expect(readdirSync(temp)).toEqual([]);
  });

  it('refuses to dump without a key', async () => {
    await expect(dumper({ BACKUP_ENCRYPTION_KEY: '' }).dump('x')).rejects.toThrow('BACKUP_ENCRYPTION_KEY');
  });
});
