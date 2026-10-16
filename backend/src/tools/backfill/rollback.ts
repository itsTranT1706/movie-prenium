import './tz'; // must stay first: forces UTC before any Date is created
import { Client } from 'pg';
import { readChangeLog, rollbackStatements } from './changelog';

async function main() {
  const file = process.argv[2];
  const apply = process.argv.includes('--apply');
  if (!file || file.startsWith('--')) throw new Error('Usage: backfill:rollback <changes.jsonl> [--apply]');
  const stmts = rollbackStatements(readChangeLog(file));
  console.log(`${stmts.length} statements (${apply ? 'APPLYING' : 'dry — pass --apply to run'})`);
  if (!apply) return;
  const url = process.env.DATABASE_URL ?? '';
  const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
  const db = new Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
  await db.connect();
  try {
    let rows = 0;
    for (const s of stmts) rows += (await db.query(s.sql, s.params as any[])).rowCount ?? 0;
    console.log(`reverted ${rows} rows (statements whose value was changed since are skipped by design)`);
  } finally { await db.end(); }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
