import { readdirSync } from 'fs';
import { join } from 'path';
import { driftFromSchema, migrate, prisma, query, recreateDatabase } from './support/database';

const MIGRATIONS = join(__dirname, '../prisma/schema/migrations');

/** Folders that production had already recorded before this branch. */
const ALREADY_DEPLOYED = [
  '20260120214553_add_media_type',
  '20260121195646_add_tmdb_fields',
  '20260128153535_add_watch_history_simple',
  '20260129121517_add_comment_system',
  '20260129135648_remove_movie_foreign_key',
  '20260129225946_add_server_name',
  '20260207020636_add_top_banner',
  '20260714000000_add_movie_id_to_banner_curated',
  '20260724000000_add_actor_alternative_names',
  '20260725000000_enable_unaccent',
  '20261022000000_add_device_tokens',
  '20261027000000_movie_full_metadata',
  '20261028000000_movie_search_indexes',
  '20261224000000_exclusive_movies',
];

const statements = (sql: string) => sql.split('\n').filter((line) => line.trim() && !line.startsWith('--'));

describe('migrations', () => {
  it('keeps every migration production has recorded', () => {
    expect(readdirSync(MIGRATIONS)).toEqual(expect.arrayContaining(ALREADY_DEPLOYED));
  });

  describe('on an empty database', () => {
    const db = 't_migrations_empty';
    beforeAll(async () => {
      await recreateDatabase(db);
      migrate(db);
    });

    it('builds exactly the Prisma schema', () => {
      expect(statements(driftFromSchema(db))).toEqual([]);
    });

    it('has the accent-insensitive search function', async () => {
      const [row] = await query<{ v: string }>(db, `SELECT public.f_unaccent('Đảo hải tặc') AS v`);
      expect(row.v).toBe('Dao hai tac');
    });

    it('is repeatable', () => {
      expect(migrate(db)).toContain('No pending migrations');
    });
  });

  describe('on a database that is already in use', () => {
    const db = 't_migrations_live';
    beforeAll(async () => {
      await recreateDatabase(db);
      // How production came to be: `db push` plus the older migrations marked as applied.
      await query(db, 'CREATE EXTENSION vector; CREATE EXTENSION pg_trgm');
      prisma(db, 'db', 'push', '--skip-generate');
      for (const name of ALREADY_DEPLOYED) {
        prisma(db, 'migrate', 'resolve', '--applied', name);
      }
      await query(
        db,
        `INSERT INTO users (id, email, password, "updatedAt") VALUES ('u1', 'a@example.test', 'x', now());
         INSERT INTO movies (id, title, slug, "updatedAt") VALUES ('m1', 'Phim', 'phim', now());
         INSERT INTO watch_history (id, "userId", "movieId") VALUES ('w1', 'u1', 'm1')`,
      );
      migrate(db);
    }, 120_000);

    it('changes nothing that exists', async () => {
      expect(statements(driftFromSchema(db))).toEqual([]);
      const [counts] = await query<Record<string, string>>(
        db,
        `SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM movies) AS movies,
                (SELECT count(*) FROM watch_history) AS history`,
      );
      expect(counts).toEqual({ users: '1', movies: '1', history: '1' });
    });
  });
});
