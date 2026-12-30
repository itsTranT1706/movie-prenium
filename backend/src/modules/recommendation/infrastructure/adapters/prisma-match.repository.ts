import { Injectable } from '@nestjs/common';
import { Prisma, ReactionType } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { LikedMovie, MatchRepositoryPort, MatchSubject } from '../../domain';

const SUBJECT = {
  id: true,
  title: true,
  genres: true,
  castNames: true,
  directors: true,
} satisfies Prisma.MovieSelect;

@Injectable()
export class PrismaMatchRepository implements MatchRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findMovie(reference: string): Promise<MatchSubject | null> {
    return this.prisma.movie.findFirst({
      where: { AND: [{ OR: [{ id: reference }, { slug: reference }] }, VISIBLE_MOVIE] },
      select: SUBJECT,
    });
  }

  async findLiked(userId: string, take: number): Promise<LikedMovie[]> {
    const [favorites, reactions, finished] = await Promise.all([
      this.prisma.favorite.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take,
        select: { movieId: true, createdAt: true },
      }),
      this.prisma.movieReaction.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        take,
        select: { movieId: true, updatedAt: true, reaction: true },
      }),
      this.prisma.watchHistory.findMany({
        where: { userId, completed: true },
        orderBy: { lastWatchedAt: 'desc' },
        take,
        select: { movieId: true, lastWatchedAt: true },
      }),
    ]);
    const poor = new Set(reactions.filter((r) => r.reaction === ReactionType.MEH).map((r) => r.movieId));
    const loved = [
      ...favorites.map((f) => ({ id: f.movieId, at: f.createdAt })),
      ...reactions.map((r) => ({ id: r.movieId, at: r.updatedAt })),
    ];
    const isLoved = new Set(loved.map(({ id }) => id));
    const newest = [...loved, ...finished.map((w) => ({ id: w.movieId, at: w.lastWatchedAt }))]
      .filter(({ id }) => !poor.has(id))
      .sort((a, b) => b.at.getTime() - a.at.getTime());
    const ids = [...new Set(newest.map(({ id }) => id))].slice(0, take);

    const movies = await this.prisma.movie.findMany({
      where: { AND: [{ id: { in: ids } }, VISIBLE_MOVIE] },
      select: SUBJECT,
    });
    const byId = new Map(movies.map((movie) => [movie.id, movie]));
    return ids.flatMap((id) => {
      const movie = byId.get(id);
      return movie ? [{ ...movie, isLoved: isLoved.has(id) }] : [];
    });
  }

  async findVectors(movieIds: string[]): Promise<Map<string, number[]>> {
    const rows = await this.prisma.$queryRaw<{ id: string; vector: string }[]>`
      SELECT id, "embedding_768"::text AS vector FROM public.movies
      WHERE id = ANY(${movieIds}) AND "embedding_768" IS NOT NULL`;
    return new Map(rows.map(({ id, vector }) => [id, JSON.parse(vector) as number[]]));
  }

  async sampleVectors(size: number): Promise<number[][]> {
    // The ids are picked first: sorting the vectors themselves would read all of them.
    const rows = await this.prisma.$queryRaw<{ vector: string }[]>`
      SELECT m."embedding_768"::text AS vector FROM public.movies m
      JOIN (
        SELECT id FROM public.movies
        WHERE "embedding_768" IS NOT NULL AND NOT "exclusiveOnly"
        ORDER BY random() LIMIT ${size}
      ) picked ON picked.id = m.id`;
    return rows.map(({ vector }) => JSON.parse(vector) as number[]);
  }
}
