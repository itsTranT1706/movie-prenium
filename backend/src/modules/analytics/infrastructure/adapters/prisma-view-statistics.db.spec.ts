/** Runs the real SQL file and queries on an empty database. */
import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import type { CachePort } from '@/shared/ports';
import { GetAnalyticsReportUseCase, GetHourlyViewsUseCase, PurgeViewEventsUseCase } from '../../application';
import { startOfVnDay, vnDate } from '../../domain';
import { PrismaViewStatisticsRepository } from './prisma-view-statistics.repository';
import { PrismaViewEventRepository } from './prisma-view-event.repository';
import { databaseUrl, recreateDatabase } from '../../../../../test/support/database';
import { AppSettingsService } from '@/modules/app-settings/application';
import { PrismaAppSettingsRepository } from '@/modules/app-settings/infrastructure/adapters/prisma-app-settings.repository';

const url = databaseUrl('t_analytics');
const DAY = 86_400_000;
const HOUR = 3_600_000;

describe('analytics on PostgreSQL', () => {
  let pool: Pool;
  let prisma: any;
  let views: PrismaViewEventRepository;
  const noCache: CachePort = { remember: (_key, _ttl, load) => load() };
  const report = (range: 7 | 30 | 90) =>
    new GetAnalyticsReportUseCase(new PrismaViewStatisticsRepository(prisma), noCache).execute(range);
  const hourlyViews = () => new GetHourlyViewsUseCase(new PrismaViewStatisticsRepository(prisma), noCache);
  const today = startOfVnDay(Date.now());
  const add = (userId: string, movieId: string, at: number, extra: any = {}) =>
    prisma.viewEvent.create({ data: { userId, movieId, createdAt: new Date(at), platform: 'app', ...extra } });

  beforeAll(async () => {
    await recreateDatabase('t_analytics');
    pool = new Pool({ connectionString: url });
    await pool.query(`
      CREATE TYPE public."MediaType" AS ENUM ('MOVIE', 'TV');
      CREATE TABLE public.users (id text PRIMARY KEY);
      CREATE TABLE public.movies (id text PRIMARY KEY, title text, "mediaType" public."MediaType", genres text[]);
      INSERT INTO public.users VALUES ('u1'), ('u2');
      INSERT INTO public.movies VALUES ('m1', 'Một', 'MOVIE', '{Hài,Kinh dị}'), ('m2', 'Hai', 'TV', '{Hài}');`);
    const sql = readFileSync(
      join(__dirname, '../../../../../prisma/schema/migrations/20261223000000_admin_analytics_settings/migration.sql'),
      'utf8',
    );
    await pool.query(sql);
    await pool.query(sql); // must be safe to run twice
    prisma = new PrismaClient({ adapter: new PrismaPg(pool) as any });
    views = new PrismaViewEventRepository(prisma);
  });
  afterAll(async () => {
    await prisma?.$disconnect();
    await pool?.end().catch(() => undefined);
  });
  beforeEach(() => prisma.viewEvent.deleteMany());

  it('groups by Vietnam day and hour, not UTC', async () => {
    await add('u1', 'm1', today + HOUR / 2); // 00:30 in Vietnam, still yesterday in UTC
    await add('u1', 'm2', today - HOUR / 2); // 23:30 yesterday
    const { daily } = await report(7);
    expect(daily).toHaveLength(7);
    expect(daily.at(-1)).toEqual({ date: vnDate(today), views: 1, previous: null });
    expect(daily.at(-2)!.views).toBe(1);
    const hourly = await hourlyViews().execute();
    expect(hourly.hours).toHaveLength(24);
    expect(hourly.hours[0].views).toBe(1);
    const yesterday = await hourlyViews().execute(vnDate(today - DAY));
    expect(yesterday.hours[23].views).toBe(1);
  });

  it('computes KPIs, ranking and shares, and compares with a fully recorded previous period', async () => {
    await add('u1', 'm1', today, { watchedSeconds: 1800, durationSeconds: 3600 });
    await add('u1', 'm2', today - 2 * DAY, {
      episodeNumber: 1,
      watchedSeconds: 1200,
      durationSeconds: 1200,
      platform: 'tv',
    });
    await add('u2', 'm2', today - DAY, { episodeNumber: 1 });
    await add('u2', 'm2', today - DAY + HOUR, { episodeNumber: 2 }); // same day: not a return
    await add('u2', 'm1', today - 13 * DAY); // first day of the previous period
    const r = await report(7);
    expect(r.kpis.views).toEqual({ value: 4, change: 300 });
    expect(r.kpis.viewers).toEqual({ value: 2, change: 100 });
    expect(r.kpis.avgWatchedSeconds.value).toBe(1500);
    expect(r.kpis.returningRate.value).toBe(50);
    expect(r.daily[0].previous).toBe(1);
    expect(r.topMovies[0]).toMatchObject({ id: 'm2', mediaType: 'TV', views: 3, completion: 100 });
    expect(r.topMovies[1]).toMatchObject({ id: 'm1', hours: 0.5, completion: 50 });
    expect(r.genres).toEqual([
      { name: 'Hài', share: 80 },
      { name: 'Kinh dị', share: 20 },
    ]);
    expect(r.platforms).toEqual([
      { platform: 'app', share: 75 },
      { platform: 'tv', share: 25 },
    ]);
  });

  it('returns an empty report before the first view', async () => {
    const r = await report(90);
    expect(r).toMatchObject({ collectingSince: null, topMovies: [], genres: [], platforms: [] });
    expect(r.kpis.returningRate).toEqual({ value: null, change: null });
  });

  it('records a view and raises only the latest matching one, never lowering it', async () => {
    await add('u1', 'm1', today - DAY);
    await views.record({ userId: 'u1', movieId: 'm1', episodeNumber: null, platform: 'web_desktop' });
    await views.updateProgress([
      { userId: 'u1', movieId: 'm1', episodeNumber: null, watchedTime: 100.6, duration: 5000 },
      { userId: 'u2', movieId: 'm1', episodeNumber: 3, watchedTime: 5, duration: 10 }, // no such view
    ]);
    await views.updateProgress([{ userId: 'u1', movieId: 'm1', episodeNumber: null, watchedTime: 20, duration: 5000 }]);
    const rows = await prisma.viewEvent.findMany({ orderBy: { createdAt: 'asc' } });
    expect(rows.map((x: any) => x.watchedSeconds)).toEqual([0, 101]);
  });

  it('purges only events past the retention', async () => {
    await add('u1', 'm1', Date.now() - 186 * DAY);
    await add('u1', 'm1', Date.now() - 184 * DAY);
    await new PurgeViewEventsUseCase(views).execute();
    expect(await prisma.viewEvent.count()).toBe(1);
  });

  it('stores and reads back settings', async () => {
    const settings = new AppSettingsService(new PrismaAppSettingsRepository(prisma), { emit: () => true } as any);
    expect((await settings.update({ sessionDays: 14, allowSignup: false }, 'u1')).sessionDays).toBe(14);
    const fresh = await new AppSettingsService(new PrismaAppSettingsRepository(prisma), {
      emit: () => true,
    } as any).get();
    expect(fresh).toMatchObject({ sessionDays: 14, allowSignup: false, backupSchedule: 'weekly' });
  });
});
