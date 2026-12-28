import './tz'; // must stay first: forces UTC before any Date is created
import type { Client } from 'pg';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { parseArgs } from './args';
import { ChangeLog } from './changelog';
import { complain, connect, isLocal, print, run } from './cli';
import { KkphimClient, TmdbClient } from './clients';
import { applyAndLog } from './apply';
import { linkCredits, selectCandidates } from './db';
import { ErrorWindow } from './errors';
import { assertSafeTargets } from './safety';
import { activeGaps, ANY_GAP_SQL, GAP_SQL } from './gaps';
import { ImageStore, httpDownloader, s3ObjectStore, sharpToWebp } from './images';
import { processMovie } from './pipeline';

const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing env ${k}`);
  return v;
};

async function audit(db: Client) {
  const count = async (where = 'true') =>
    (await db.query<{ n: number }>(`SELECT count(*)::int n FROM public.movies WHERE ${where}`)).rows[0].n;
  const total = await count();
  print(`movies: ${total}`);
  for (const [gap, sql] of Object.entries(GAP_SQL)) {
    const n = await count(sql);
    print(`${gap.padEnd(18)} ${String(n).padStart(6)}  ${((n / total) * 100).toFixed(1)}%`);
  }
  print(`any gap            ${await count(ANY_GAP_SQL)}`);
}

async function pool<T>(items: T[], size: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const dbUrl = need('DATABASE_URL');
  assertSafeTargets({
    mode: o.mode,
    dbIsLocal: isLocal(dbUrl),
    phases: o.phases,
    b2Configured: !!process.env.B2_ACCESS_KEY_ID,
  });
  const db = await connect(dbUrl);
  try {
    if (o.mode === 'audit') {
      await db.query('SET default_transaction_read_only = on');
      return await audit(db);
    }

    mkdirSync(o.out, { recursive: true });
    const dry = o.mode === 'dry-run';
    if (dry) await db.query('SET default_transaction_read_only = on');
    const log = new ChangeLog(join(o.out, dry ? 'dry-run-changes.jsonl' : 'changes.jsonl'));
    const ckFile = join(o.out, dry ? 'dry-run-checkpoint.json' : 'checkpoint.json');
    let cursor =
      o.resume && existsSync(ckFile) ? (JSON.parse(readFileSync(ckFile, 'utf8')) as { cursor: string }).cursor : '';

    const images = new ImageStore({
      store: dry
        ? { exists: () => Promise.resolve(false), put: () => Promise.resolve() }
        : await s3ObjectStore(process.env),
      download: httpDownloader,
      toWebp: sharpToWebp,
      dryRun: dry,
    });
    const deps = {
      kk: new KkphimClient(),
      tmdb: new TmdbClient({
        apiKey: need('TMDB_API_KEY'),
        baseUrl: process.env.TMDB_BASE_URL ?? 'https://api.tmdb.org/3',
      }),
      images,
      opts: { phases: o.phases, backdrops: o.backdrops, posters: o.posters },
    };

    const stats: Record<string, number> = { processed: 0, changed: 0, columns: 0, actors: 0, companies: 0, errors: 0 };
    const gaps = activeGaps(o.phases, o);
    const withCredits = o.phases.has(3);
    const failedFile = join(o.out, 'failed.jsonl');
    const breaker = new ErrorWindow(50, 20);
    let tripped = false;
    const retryIds = o.retryFailed
      ? [
          ...new Set(
            readFileSync(failedFile, 'utf8')
              .split('\n')
              .filter(Boolean)
              .map((l) => (JSON.parse(l) as { id: string }).id),
          ),
        ]
      : undefined;
    if (retryIds) print(`retrying ${retryIds.length} previously failed movies`);

    let remaining = o.limit;
    while (remaining > 0 && !tripped) {
      const batch = await selectCandidates(
        db,
        cursor,
        retryIds ? retryIds.length : Math.min(200, remaining),
        gaps,
        withCredits,
        retryIds,
      );
      if (batch.length === 0) break;
      await pool(batch, o.concurrency, async (row) => {
        if (tripped) return;
        try {
          const out = await processMovie(row, deps);
          stats.processed++;
          if (out.skipped) stats[`skipped:${out.skipped}`] = (stats[`skipped:${out.skipped}`] ?? 0) + 1;
          const r = await applyAndLog(db, log, row, out, dry);
          stats.columns += r.applied.length;
          if (r.applied.length) stats.changed++;
          if (!dry && withCredits && (out.credits || out.companies)) {
            const l = await linkCredits(db, row.id, out.credits, out.companies, images);
            stats.actors += l.actors;
            stats.companies += l.companies;
            for (const k of l.links)
              log.record({ id: row.id, column: `link:${k.kind}`, old: null, new: { a: k.a, b: k.b }, via: out.via });
          }
          breaker.record(true);
        } catch (e) {
          stats.errors++;
          appendFileSync(
            failedFile,
            JSON.stringify({
              id: row.id,
              slug: row.slug,
              error: (e as Error).message.slice(0, 300),
              at: new Date().toISOString(),
            }) + '\n',
          );
          complain(`✗ ${row.slug}: ${(e as Error).message}`);
          if (breaker.record(false)) tripped = true;
        }
      });
      if (tripped) {
        complain(
          'ABORTING: too many recent errors (an outage, a bad API key or a lost DB connection?). The checkpoint was NOT advanced for this batch; fix the cause and rerun with --resume, or use --retry-failed.',
        );
        break;
      }
      if (!retryIds) {
        cursor = batch[batch.length - 1].id;
        writeFileSync(ckFile, JSON.stringify({ cursor, at: new Date().toISOString(), stats }));
      }
      remaining -= batch.length;
      if (retryIds) break;
      print(`… cursor=${cursor.slice(0, 8)} ${JSON.stringify(stats)}`);
    }
    print(`${dry ? 'DRY-RUN (no DB/B2 writes)' : 'APPLIED'} ${JSON.stringify(stats)}`);
    writeFileSync(
      join(o.out, dry ? 'dry-run-report.json' : 'report.json'),
      JSON.stringify({ mode: o.mode, options: { ...o, phases: [...o.phases] }, stats }, null, 2),
    );
  } finally {
    await db.end();
  }
}

run(main);
