import { Client } from 'pg';
import { readChangeLog, rollbackStatements } from './changelog';

async function main() {
  const file = process.argv[2];
  const apply = process.argv.includes('--apply');
  if (!file || file.startsWith('--')) throw new Error('Usage: backfill:rollback <changes.jsonl> [--apply]');
  const stmts = rollbackStatements(readChangeLog(file));
  console.log(`${stmts.length} statements (${apply ? 'APPLYING' : 'dry — pass --apply to run'})`);
  if (!apply) return;
  const db = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await db.connect();
  try { for (const s of stmts) await db.query(s.sql, s.params as any[]); } finally { await db.end(); }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
