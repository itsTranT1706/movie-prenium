import { Client } from 'pg';
import { databaseUrl, recreateDatabase } from '../../../test/support/database';
import { applyPatch, linkCredits } from './db';

const url = databaseUrl('t_backfill');

describe('applyPatch on a real Postgres', () => {
  let db: Client;
  beforeAll(async () => {
    await recreateDatabase('t_backfill');
    db = new Client({ connectionString: url });
    await db.connect();
    await db.query(`DROP TABLE IF EXISTS public.movies CASCADE`);
    await db.query(`CREATE TABLE public.movies (
      id text PRIMARY KEY, slug text, title text, "originalTitle" text, "mediaType" text, description text, "externalId" text, "imdbId" text,
      "originalLanguage" text, "trailerUrl" text, "posterUrl" text, "backdropUrl" text, "logoUrl" text, backdrops text[], posters text[], genres text[],
      duration int, rating double precision, "releaseDate" timestamp(3), "time" text, "updatedAt" timestamp(3) NOT NULL DEFAULT '2000-01-01')`);
  });
  afterAll(async () => {
    await db.query(`DROP TABLE IF EXISTS public.movies CASCADE`);
    await db.end();
  });
  beforeEach(async () => {
    await db.query('DELETE FROM public.movies');
  });

  const row = async (id: string) => (await db.query('SELECT * FROM public.movies WHERE id = $1', [id])).rows[0];
  const insert = (id: string, o: Record<string, unknown> = {}) =>
    db.query(
      `INSERT INTO public.movies (id, slug, title, description, "imdbId", genres, backdrops, rating, "logoUrl") VALUES ($1,$2,'t',$3,$4,$5,$6,$7,$8)`,
      [
        id,
        id,
        o.description ?? null,
        o.imdbId ?? null,
        o.genres ?? [],
        o.backdrops ?? [],
        o.rating ?? null,
        o.logoUrl ?? null,
      ],
    );

  it('reports only the columns that were empty and never overwrites a filled one', async () => {
    await insert('m1', { description: 'already here' });
    const r = await applyPatch(db, 'm1', { description: 'new', imdbId: 'tt1' });
    expect(r.applied).toEqual(['imdbId']);
    const m = await row('m1');
    expect(m.description).toBe('already here');
    expect(m.imdbId).toBe('tt1');
  });

  it('fills arrays, numbers and timestamps and leaves updatedAt untouched', async () => {
    await insert('m2');
    const r = await applyPatch(db, 'm2', {
      genres: ['A', 'B'],
      backdrops: ['x'],
      rating: 7.3,
      releaseDate: new Date(Date.UTC(2020, 0, 1)),
      duration: 90,
    });
    expect(r.applied.sort()).toEqual(['backdrops', 'duration', 'genres', 'rating', 'releaseDate']);
    const m = await row('m2');
    expect(m.genres).toEqual(['A', 'B']);
    expect(m.rating).toBe(7.3);
    expect((await db.query(`SELECT "updatedAt"::text AS u FROM public.movies WHERE id = 'm2'`)).rows[0].u).toBe(
      '2000-01-01 00:00:00',
    );
  });

  it('treats an invalid non-empty logo as a gap but keeps a valid one', async () => {
    await insert('m3', { logoUrl: 'movies/poster/m3.webp' });
    await insert('m4', { logoUrl: 'movies/logo/m4.webp' });
    expect((await applyPatch(db, 'm3', { logoUrl: 'movies/logo/m3.webp' })).applied).toEqual(['logoUrl']);
    expect((await applyPatch(db, 'm4', { logoUrl: 'movies/logo/other.webp' })).applied).toEqual([]);
    expect((await row('m4')).logoUrl).toBe('movies/logo/m4.webp');
  });

  it('returns nothing for a row that does not exist', async () => {
    expect((await applyPatch(db, 'ghost', { description: 'x' })).applied).toEqual([]);
  });

  it('treats a TMDB-link logo as a gap (replaced by our own file) but keeps an owned CDN-URL logo', async () => {
    await insert('m6', { logoUrl: 'https://image.tmdb.org/t/p/w500/x.png' });
    await insert('m7', { logoUrl: 'https://img.phephimblog.buzz/movies/logo/m7.webp' });
    expect((await applyPatch(db, 'm6', { logoUrl: 'movies/logo/m6.webp' })).applied).toEqual(['logoUrl']);
    expect((await applyPatch(db, 'm7', { logoUrl: 'movies/logo/other.webp' })).applied).toEqual([]);
  });

  it('a whitespace-only value counts as empty on both sides', async () => {
    await insert('m5', { description: '\n ' });
    expect((await applyPatch(db, 'm5', { description: 'real' })).applied).toEqual(['description']);
    expect((await row('m5')).description).toBe('real');
  });
});

describe('linkCredits on a real Postgres', () => {
  let db: Client;
  beforeAll(async () => {
    db = new Client({ connectionString: url });
    await db.connect();
    await db.query(
      `DROP TABLE IF EXISTS public."_ActorToMovie", public."_MovieToProductionCompany", public.actors, public.production_companies, public.movies2`,
    );
    await db.query(`CREATE TABLE public.movies2 (id text PRIMARY KEY)`);
    await db.query(
      `CREATE TABLE public.actors (id text PRIMARY KEY, "externalId" text UNIQUE NOT NULL, name text NOT NULL, "profileUrl" text, "knownForDepartment" text, "alternativeNames" text[] NOT NULL DEFAULT '{}', "createdAt" timestamp NOT NULL DEFAULT now())`,
    );
    await db.query(
      `CREATE TABLE public.production_companies (id text PRIMARY KEY, "externalId" text UNIQUE NOT NULL, name text NOT NULL, "logoUrl" text, "originCountry" text, "createdAt" timestamp NOT NULL DEFAULT now(), "updatedAt" timestamp NOT NULL DEFAULT now())`,
    );
    await db.query(`CREATE TABLE public."_ActorToMovie" ("A" text NOT NULL, "B" text NOT NULL, PRIMARY KEY ("A","B"))`);
    await db.query(
      `CREATE TABLE public."_MovieToProductionCompany" ("A" text NOT NULL, "B" text NOT NULL, PRIMARY KEY ("A","B"))`,
    );
    await db.query(`INSERT INTO public.movies2 VALUES ('m1'), ('m2')`);
  });
  afterAll(async () => {
    await db.query(
      `DROP TABLE IF EXISTS public."_ActorToMovie", public."_MovieToProductionCompany", public.actors, public.production_companies, public.movies2`,
    );
    await db.end();
  });

  const cast = [
    { id: 1, name: 'Tom Hanks', order: 0 },
    { id: 2, name: '張三', order: 1 },
    { id: 1, name: 'Tom Hanks', order: 2 },
  ];
  const companies = [{ id: 9, name: 'Co', origin_country: 'US' }];

  it('links Latin cast and companies once, shares actors across movies, and is idempotent', async () => {
    const imgs = { upload: async (k: string) => k };
    const r1 = await linkCredits(
      db,
      'm1',
      { cast: cast.map((c) => ({ ...c, profile_path: '/p.jpg' })) },
      companies,
      imgs,
    );
    expect(r1).toMatchObject({ actors: 1, companies: 1 });
    const again = await linkCredits(db, 'm1', { cast }, companies, imgs);
    expect(again).toMatchObject({ actors: 0, companies: 0 });
    await linkCredits(db, 'm2', { cast }, companies, imgs);
    expect((await db.query(`SELECT "profileUrl" FROM public.actors`)).rows[0].profileUrl).toBe('actors/1.webp');
    expect((await db.query('SELECT count(*)::int n FROM public.actors')).rows[0].n).toBe(1);
    expect((await db.query('SELECT count(*)::int n FROM public."_ActorToMovie"')).rows[0].n).toBe(2);
    expect((await db.query('SELECT count(*)::int n FROM public.production_companies')).rows[0].n).toBe(1);
  });
});
