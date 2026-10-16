import { Client } from 'pg';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { parseArgs } from './args';
import { ChangeLog } from './changelog';
import { KkphimClient, TmdbClient } from './clients';
import { applyPatch, linkCredits, selectCandidates } from './db';
import { ANY_GAP_SQL, GAP_SQL } from './gaps';
import { ImageStore, httpDownloader, s3ObjectStore, sharpToWebp } from './images';
import { processMovie } from './pipeline';

const need = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`Missing env ${k}`); return v; };

async function audit(db: Client) {
  const total = (await db.query('SELECT count(*)::int n FROM public.movies')).rows[0].n;
  console.log(`movies: ${total}`);
  for (const [gap, sql] of Object.entries(GAP_SQL)) {
    const n = (await db.query(`SELECT count(*)::int n FROM public.movies WHERE ${sql}`)).rows[0].n;
    console.log(`${gap.padEnd(18)} ${String(n).padStart(6)}  ${((n / total) * 100).toFixed(1)}%`);
  }
  console.log(`any gap            ${(await db.query(`SELECT count(*)::int n FROM public.movies WHERE ${ANY_GAP_SQL}`)).rows[0].n}`);
}

async function pool<T>(items: T[], size: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const db = new Client({ connectionString: need('DATABASE_URL'), ssl: { rejectUnauthorized: false } });
  await db.connect();
  try {
    if (o.mode === 'audit') { await db.query('SET default_transaction_read_only = on'); return await audit(db); }

    mkdirSync(o.out, { recursive: true });
    const dry = o.mode === 'dry-run';
    if (dry) await db.query('SET default_transaction_read_only = on');
    const log = new ChangeLog(join(o.out, dry ? 'dry-run-changes.jsonl' : 'changes.jsonl'));
    const ckFile = join(o.out, dry ? 'dry-run-checkpoint.json' : 'checkpoint.json');
    let cursor = o.resume && existsSync(ckFile) ? JSON.parse(readFileSync(ckFile, 'utf8')).cursor : '';

    const images = new ImageStore({
      store: dry ? { exists: async () => false, put: async () => {} } : await s3ObjectStore(process.env),
      download: httpDownloader, toWebp: sharpToWebp, dryRun: dry,
    });
    const deps = {
      kk: new KkphimClient(),
      tmdb: new TmdbClient({ apiKey: need('TMDB_API_KEY'), baseUrl: process.env.TMDB_BASE_URL ?? 'https://api.tmdb.org/3' }),
      images,
      opts: { phases: o.phases, backdrops: o.backdrops, posters: o.posters },
    };

    const stats: Record<string, number> = { processed: 0, changed: 0, columns: 0, actors: 0, companies: 0, errors: 0 };
    let remaining = o.limit;
    while (remaining > 0) {
      const batch = await selectCandidates(db, cursor, Math.min(200, remaining));
      if (batch.length === 0) break;
      await pool(batch, o.concurrency, async (row) => {
        try {
          const out = await processMovie(row, deps);
          stats.processed++;
          if (out.skipped) stats[`skipped:${out.skipped}`] = (stats[`skipped:${out.skipped}`] ?? 0) + 1;
          const cols = Object.keys(out.patch);
          if (cols.length) stats.changed++;
          for (const c of cols) log.record({ id: row.id, column: c, old: (row as any)[c] ?? null, new: (out.patch as any)[c], via: out.via });
          if (!dry) {
            const r = await applyPatch(db, row.id, out.patch);
            stats.columns += r.applied.length;
            if (o.phases.has(3) && (out.credits || out.companies)) {
              const l = await linkCredits(db, row.id, out.credits, out.companies);
              stats.actors += l.actors; stats.companies += l.companies;
            }
          } else stats.columns += cols.length;
        } catch (e) {
          stats.errors++;
          console.error(`✗ ${row.slug}: ${(e as Error).message}`);
        }
      });
      cursor = batch[batch.length - 1].id;
      remaining -= batch.length;
      writeFileSync(ckFile, JSON.stringify({ cursor, at: new Date().toISOString(), stats }));
      console.log(`… cursor=${cursor.slice(0, 8)} ${JSON.stringify(stats)}`);
    }
    console.log(dry ? 'DRY-RUN (no DB/B2 writes)' : 'APPLIED', JSON.stringify(stats));
    writeFileSync(join(o.out, dry ? 'dry-run-report.json' : 'report.json'), JSON.stringify({ mode: o.mode, options: { ...o, phases: [...o.phases] }, stats }, null, 2));
  } finally { await db.end(); }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
