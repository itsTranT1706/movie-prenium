import './tz'; // must stay first: forces UTC before any Date is created
import { connect, print, run } from './cli';
import { readChangeLog, rollbackStatements } from './changelog';

async function main() {
  const file = process.argv[2];
  const apply = process.argv.includes('--apply');
  if (!file || file.startsWith('--')) throw new Error('Usage: backfill:rollback <changes.jsonl> [--apply]');
  const stmts = rollbackStatements(readChangeLog(file));
  print(`${stmts.length} statements (${apply ? 'APPLYING' : 'dry — pass --apply to run'})`);
  if (!apply) return;
  const db = await connect(process.env.DATABASE_URL ?? '');
  try {
    let rows = 0;
    for (const s of stmts) rows += (await db.query(s.sql, s.params)).rowCount ?? 0;
    print(`reverted ${rows} rows (statements whose value was changed since are skipped by design)`);
  } finally {
    await db.end();
  }
}

run(main);
