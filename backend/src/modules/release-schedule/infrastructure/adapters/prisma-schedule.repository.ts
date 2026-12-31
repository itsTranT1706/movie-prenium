import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { EXCLUSIVE_SELECT, exclusiveOf } from '@/shared/infrastructure/prisma/visible-movie';
import {
  CmsRelease,
  DueRelease,
  MovieOfRelease,
  Release,
  ReleaseKind,
  ScheduledRelease,
  ScheduleRepositoryPort,
} from '../../domain';

const MOVIE = {
  id: true,
  slug: true,
  externalId: true,
  posterUrl: true,
  backdropUrl: true,
  exclusiveOnly: true,
  ...EXCLUSIVE_SELECT,
} satisfies Prisma.MovieSelect;

type Row = Prisma.ScheduleEntryGetPayload<{ include: { movie: { select: typeof MOVIE } } }>;

const toDate = (day: string) => new Date(`${day}T00:00:00.000Z`);

function toRelease({ kind, date, ...row }: Omit<Row, 'movie'>): Release {
  const { id, titleKey, time, title, originalTitle, season, episode, lastEpisode, episodeName } = row;
  const { posterUrl, backdropUrl, genres } = row;
  return {
    ...{ id, titleKey, time, title, originalTitle, season, episode, lastEpisode, episodeName },
    ...{ posterUrl, backdropUrl, genres },
    kind: kind as ReleaseKind,
    date: date.toISOString().slice(0, 10),
  };
}

/** Null for a movie users may not open. */
function toMovie(movie: Row['movie']): MovieOfRelease | null {
  if (!movie) return null;
  const { exclusiveOnly, exclusive, ...rest } = movie;
  const { isExclusive } = exclusiveOf({ exclusive });
  return exclusiveOnly && !isExclusive ? null : { ...rest, isExclusive };
}

@Injectable()
export class PrismaScheduleRepository implements ScheduleRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async replace(from: string, to: string, releases: CmsRelease[]): Promise<void> {
    const movieIds = await this.findMovies(releases);
    const rows = releases.map(({ slug: _slug, tmdbId: _tmdbId, mediaType: _mediaType, ...release }) => ({
      ...release,
      movieId: movieIds.get(release.id) ?? null,
    }));
    await this.prisma.$transaction([
      this.prisma.scheduleEntry.deleteMany({
        where: { date: { gte: toDate(from), lte: toDate(to) }, id: { notIn: rows.map(({ id }) => id) } },
      }),
      this.prisma.$executeRaw`
        INSERT INTO public.schedule_entries (id, "titleKey", kind, date, time, title, "originalTitle", season, episode,
          "lastEpisode", "episodeName", "posterUrl", "backdropUrl", genres, "movieId")
        SELECT DISTINCT ON (id) id, "titleKey", kind, date, time, title, "originalTitle", season, episode,
          "lastEpisode", "episodeName", "posterUrl", "backdropUrl", genres, "movieId"
        FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS r(id text, "titleKey" text, kind text, date date,
          time text, title text, "originalTitle" text, season int, episode int, "lastEpisode" int, "episodeName" text,
          "posterUrl" text, "backdropUrl" text, genres text[], "movieId" text)
        ON CONFLICT (id) DO UPDATE SET "titleKey" = excluded."titleKey", kind = excluded.kind, date = excluded.date,
          time = excluded.time, title = excluded.title, "originalTitle" = excluded."originalTitle",
          season = excluded.season, episode = excluded.episode, "lastEpisode" = excluded."lastEpisode",
          "episodeName" = excluded."episodeName", "posterUrl" = excluded."posterUrl",
          "backdropUrl" = excluded."backdropUrl", genres = excluded.genres, "movieId" = excluded."movieId",
          "notifiedAt" = CASE WHEN schedule_entries.date = excluded.date THEN schedule_entries."notifiedAt" END`,
    ]);
  }

  async find(from: string, to: string, userId: string): Promise<ScheduledRelease[]> {
    const rows = await this.prisma.scheduleEntry.findMany({
      where: { date: { gte: toDate(from), lte: toDate(to) } },
      orderBy: [{ date: 'asc' }, { time: { sort: 'asc', nulls: 'last' } }, { title: 'asc' }, { id: 'asc' }],
      include: { movie: { select: MOVIE } },
    });
    const movieId = { in: rows.flatMap((row) => row.movieId ?? []) };
    const [reminders, favorites, unfinished] = await Promise.all([
      this.prisma.scheduleReminder.findMany({ where: { userId }, select: { titleKey: true } }),
      this.prisma.favorite.findMany({ where: { userId, movieId }, select: { movieId: true } }),
      this.prisma.watchHistory.findMany({ where: { userId, movieId, completed: false }, select: { movieId: true } }),
    ]);
    const reminded = new Set(reminders.map((row) => row.titleKey));
    const favorite = new Set(favorites.map((row) => row.movieId));
    const followed = new Set([...favorite, ...unfinished.map((row) => row.movieId)]);
    return rows.map(({ movie: record, ...row }) => {
      const movie = toMovie(record);
      const isReminded = reminded.has(row.titleKey);
      return {
        ...toRelease(row),
        movie: movie && { ...movie, isFavorite: favorite.has(movie.id) },
        isReminded,
        isFollowed: isReminded || (row.movieId !== null && followed.has(row.movieId)),
      };
    });
  }

  async hasTitle(titleKey: string): Promise<boolean> {
    return (await this.prisma.scheduleEntry.findFirst({ where: { titleKey }, select: { id: true } })) !== null;
  }

  async setReminder(userId: string, titleKey: string, isOn: boolean): Promise<void> {
    const data = [{ userId, titleKey }];
    if (isOn) await this.prisma.scheduleReminder.createMany({ data, skipDuplicates: true });
    else await this.prisma.scheduleReminder.deleteMany({ where: { userId, titleKey } });
  }

  async takeDue(day: string, time: string, defaultTime: string): Promise<DueRelease[]> {
    const taken = await this.prisma.scheduleEntry.updateManyAndReturn({
      where: {
        date: toDate(day),
        notifiedAt: null,
        AND: [
          { OR: [{ time: { lte: time } }, ...(defaultTime <= time ? [{ time: null }] : [])] },
          { OR: [{ movieId: null }, { movie: { exclusiveOnly: true } }] },
        ],
      },
      data: { notifiedAt: new Date() },
      include: { movie: { select: MOVIE } },
    });
    if (!taken.length) return [];
    const reminders = await this.prisma.scheduleReminder.findMany({
      where: { titleKey: { in: taken.map((row) => row.titleKey) } },
      select: { userId: true, titleKey: true },
    });
    const users = new Map<string, string[]>();
    for (const { titleKey, userId } of reminders) users.set(titleKey, [...(users.get(titleKey) ?? []), userId]);
    return taken.map(({ movie, ...row }) => ({
      ...toRelease(row),
      movie: toMovie(movie),
      userIds: users.get(row.titleKey) ?? [],
    }));
  }

  /** The movie in the catalog by release: the CMS uses the same slugs; the TMDB id is for those it named otherwise. */
  private async findMovies(releases: CmsRelease[]): Promise<Map<string, string>> {
    const movies = await this.prisma.movie.findMany({
      where: {
        OR: [
          { slug: { in: releases.flatMap(({ slug }) => slug ?? []) } },
          { externalId: { in: releases.flatMap(({ tmdbId }) => tmdbId ?? []) } },
        ],
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, slug: true, externalId: true, mediaType: true },
    });
    const bySlug = new Map(movies.map((movie) => [movie.slug, movie.id]));
    const byTmdbId = new Map(movies.map((movie) => [`${movie.mediaType}:${movie.externalId}`, movie.id]));
    return new Map(
      releases.flatMap(({ id, slug, tmdbId, mediaType }) => {
        const movieId = (slug && bySlug.get(slug)) || (tmdbId && byTmdbId.get(`${mediaType}:${tmdbId}`));
        return movieId ? [[id, movieId] as const] : [];
      }),
    );
  }
}
