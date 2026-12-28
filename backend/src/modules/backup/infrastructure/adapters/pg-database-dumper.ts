import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn } from 'child_process';
import { once } from 'events';
import { createWriteStream } from 'fs';
import { mkdtemp, open, rm, stat } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { pipeline } from 'stream/promises';
import { createGzip } from 'zlib';
import { BackupArchive, DatabaseDumperPort } from '../../domain';
import { createEncryptStream } from './openssl-encryption';

// Live refresh tokens have no use in a backup: after a restore everyone signs in again.
const ARGUMENTS = ['--no-owner', '--no-acl', '--exclude-table-data=public.refresh_tokens'];
const MAX_ERROR_TEXT = 2000;

/** pg_dump, gzip and AES in one stream: what reaches the disk is already encrypted. */
@Injectable()
export class PgDatabaseDumper implements DatabaseDumperPort {
  constructor(private readonly config: ConfigService) {}

  async dump(name: string): Promise<BackupArchive> {
    // The dump holds password hashes and emails: it never leaves this process in the clear.
    const key = this.config.get<string>('BACKUP_ENCRYPTION_KEY');
    if (!key) throw new Error('BACKUP_ENCRYPTION_KEY is not set');
    const folder = await mkdtemp(join(tmpdir(), 'phephim-backup-'));
    const discard = () => rm(folder, { recursive: true, force: true });
    try {
      const path = join(folder, name);
      await this.write(path, key);
      return { name, size: (await stat(path)).size, read: (start, end) => readPart(path, start, end), discard };
    } catch (error) {
      await discard();
      throw error;
    }
  }

  private async write(path: string, key: string): Promise<void> {
    const file = createWriteStream(path, { mode: 0o600 });
    // Ready before pg_dump starts: Node throws away the output of a program that ends before anyone reads it.
    const encrypt = await createEncryptStream(key, file);
    const pgDump = spawn('pg_dump', ARGUMENTS, {
      env: { ...process.env, ...connection(this.config.getOrThrow<string>('DATABASE_URL')) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let complaint = '';
    pgDump.stderr.on('data', (chunk: Buffer) => (complaint = (complaint + chunk.toString()).slice(-MAX_ERROR_TEXT)));
    // Listened for before anything is awaited: a missing pg_dump reports itself at once.
    const finished = once(pgDump, 'close') as Promise<[number | null]>;
    finished.catch(() => undefined);
    await pipeline(pgDump.stdout, createGzip(), encrypt, file);
    const [code] = await finished;
    // A dump that broke off is a valid file too. Only the exit code tells.
    if (code !== 0) throw new Error(`pg_dump ended with ${code}: ${complaint.trim()}`);
  }
}

/** Passed by environment: arguments are visible to every process of the machine. */
function connection(databaseUrl: string): Record<string, string> {
  const url = new URL(databaseUrl);
  const sslMode = url.searchParams.get('sslmode');
  return {
    PGHOST: url.hostname,
    PGPORT: url.port || '5432',
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    ...(sslMode && { PGSSLMODE: sslMode }),
  };
}

async function readPart(path: string, start: number, end: number): Promise<Buffer> {
  const file = await open(path);
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(end - start), 0, end - start, start);
    return buffer.subarray(0, bytesRead);
  } finally {
    await file.close();
  }
}
