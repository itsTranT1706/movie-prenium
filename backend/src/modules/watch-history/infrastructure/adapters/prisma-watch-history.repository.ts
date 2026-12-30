import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { MOVIE_CARD_SELECT, toMovieCard } from '@/shared/infrastructure/prisma/movie-card.select';
import { EXCLUSIVE_SELECT, exclusiveOf, VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import {
  AbandonedMovie,
  HistoryEntry,
  MovieState,
  OpenedEpisode,
  Progress,
  UnfinishedEntry,
  WatchEntry,
  WatchHistoryRepositoryPort,
} from '../../domain';

@Injectable()
export class PrismaWatchHistoryRepository implements WatchHistoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findEpisode(userId: string, movieId: string): Promise<number | null | undefined> {
    const where = { userId_movieId: { userId, movieId } };
    return (await this.prisma.watchHistory.findUnique({ where, select: { episodeNumber: true } }))?.episodeNumber;
  }

  open({ userId, movieId, ...opened }: OpenedEpisode): Promise<WatchEntry> {
    const watched = { ...opened, lastWatchedAt: new Date(), completed: false };
    return this.prisma.watchHistory.upsert({
      where: { userId_movieId: { userId, movieId } },
      update: watched,
      create: { userId, movieId, ...watched },
    });
  }

  async findUnfinished(userId: string, take: number): Promise<UnfinishedEntry[]> {
    const rows = await this.prisma.watchHistory.findMany({
      where: { userId, completed: false, movie: VISIBLE_MOVIE },
      orderBy: { lastWatchedAt: 'desc' },
      take,
      select: {
        id: true,
        episodeNumber: true,
        serverName: true,
        serverDisplayName: true,
        lastWatchedAt: true,
        watchedTime: true,
        duration: true,
        movie: {
          select: {
            id: true,
            externalId: true,
            title: true,
            posterUrl: true,
            backdropUrl: true,
            mediaType: true,
            slug: true,
            provider: true,
            ...EXCLUSIVE_SELECT,
          },
        },
      },
    });
    return rows.map(({ movie: { exclusive, ...movie }, ...entry }) => ({
      ...entry,
      movie: { ...movie, isExclusive: exclusiveOf({ exclusive }).isExclusive },
    }));
  }

  async findByUser(userId: string, take: number, skip: number): Promise<HistoryEntry[]> {
    const rows = await this.prisma.watchHistory.findMany({
      where: { userId, movie: VISIBLE_MOVIE },
      orderBy: { lastWatchedAt: 'desc' },
      take,
      skip,
      include: {
        movie: { select: { ...MOVIE_CARD_SELECT, provider: true, status: true, viewCount: true, year: true } },
      },
    });
    return rows.map(({ movie, ...entry }) => ({ ...entry, movie: toMovieCard(movie) }));
  }

  async findEpisodes(userId: string, movieId: string, episodeNumber?: number): Promise<(number | null)[]> {
    const where = { userId, movieId, episodeNumber };
    const entries = await this.prisma.watchHistory.findMany({ where, select: { episodeNumber: true } });
    return entries.map((entry) => entry.episodeNumber);
  }

  async delete(userId: string, movieId: string, episodeNumber?: number): Promise<void> {
    await this.prisma.watchHistory.deleteMany({ where: { userId, movieId, episodeNumber } });
  }

  async findMovieStates(movieIds: string[]): Promise<Map<string, MovieState>> {
    if (!movieIds.length) return new Map();
    const movies = await this.prisma.movie.findMany({
      where: { id: { in: movieIds } },
      select: { id: true, slug: true, mediaType: true, status: true },
    });
    const shows = movies.flatMap(({ mediaType, slug }) => (mediaType === 'TV' && slug ? [slug] : []));
    const states = shows.length
      ? await this.prisma.movieSyncState.findMany({
          where: { movieSlug: { in: shows } },
          select: { movieSlug: true, latestEpisode: true },
        })
      : [];
    const latest = new Map(states.map((s) => [s.movieSlug, s.latestEpisode]));
    return new Map(
      movies.map(({ id, slug, mediaType, status }) => [
        id,
        { mediaType, status, latestEpisode: (slug && latest.get(slug)) || null },
      ]),
    );
  }

  async saveProgress(items: (Progress & { completed: boolean })[]): Promise<void> {
    const rows = items.map(
      (item) =>
        Prisma.sql`(${randomUUID()}::text, ${item.userId}::text, ${item.movieId}::text, ${item.episodeNumber}::int, ${item.completed}::boolean, ${item.watchedTime}::float8, ${item.duration}::float8, ${new Date(item.lastWatchedAt)}::timestamp, ${item.serverName}::text, ${item.serverDisplayName}::text)`,
    );
    // Without the joins the foreign key of one deleted account or movie would refuse the whole statement, and with it
    // the progress of everyone else in the batch.
    await this.prisma.$executeRaw`
      INSERT INTO public.watch_history
        ("id", "userId", "movieId", "episodeNumber", "completed", "watchedTime", "duration", "firstWatchedAt", "lastWatchedAt", "serverName", "serverDisplayName")
      SELECT v.id, v.user_id, v.movie_id, v.episode, v.completed, v.watched, v.duration, v.at, v.at, v.server, v.server_label
      FROM (VALUES ${Prisma.join(rows)})
        AS v (id, user_id, movie_id, episode, completed, watched, duration, at, server, server_label)
      JOIN public.users u ON u.id = v.user_id
      JOIN public.movies m ON m.id = v.movie_id
      ON CONFLICT ("userId", "movieId") DO UPDATE SET
        "episodeNumber" = EXCLUDED."episodeNumber",
        "watchedTime" = EXCLUDED."watchedTime",
        "duration" = EXCLUDED."duration",
        "completed" = EXCLUDED."completed",
        "lastWatchedAt" = EXCLUDED."lastWatchedAt",
        "serverName" = COALESCE(EXCLUDED."serverName", watch_history."serverName"),
        "serverDisplayName" = COALESCE(EXCLUDED."serverDisplayName", watch_history."serverDisplayName")`;
  }

  async findAbandoned(from: Date, to: Date): Promise<AbandonedMovie[]> {
    const [unfinished, reminders] = await Promise.all([
      this.prisma.watchHistory.findMany({
        where: { completed: false, lastWatchedAt: { gte: from, lt: to } },
        select: { userId: true, movieId: true, movie: { select: { title: true, slug: true } } },
      }),
      this.prisma.notification.findMany({
        where: { type: 'WATCH_REMINDER', createdAt: { gte: from } },
        select: { userId: true, data: true },
      }),
    ]);
    const reminded = new Set(reminders.map((r) => `${r.userId}:${(r.data as { movieId?: string } | null)?.movieId}`));
    return unfinished
      .filter(({ userId, movieId }) => !reminded.has(`${userId}:${movieId}`))
      .map(({ userId, movieId, movie }) => ({ userId, movieId, ...movie }));
  }
}
