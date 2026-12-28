import { query } from './database';
import { TEST_DB } from './env';
import { TEMPLATE_DB } from './global-setup';

/** Gives the current worker a new copy of the migrated template (a file copy in Postgres, so it is quick). */
export async function freshDatabase(): Promise<void> {
  await query('postgres', `DROP DATABASE IF EXISTS "${TEST_DB}" WITH (FORCE)`);
  await query('postgres', `CREATE DATABASE "${TEST_DB}" TEMPLATE "${TEMPLATE_DB}"`);
}
