import { LOCAL_PG, migrate, query, recreateDatabase } from './database';

export const TEMPLATE_DB = 't_template';

/** One migrated database that every test file copies. Runs once per project and `jest` run. */
export default async function globalSetup(): Promise<void> {
  try {
    await query('postgres', 'SELECT 1');
  } catch {
    throw new Error(`No Postgres at ${LOCAL_PG.replace(/:[^:@/]+@/, ':***@')}. Start it with: npm run services:up`);
  }
  await recreateDatabase(TEMPLATE_DB);
  migrate(TEMPLATE_DB);
}
