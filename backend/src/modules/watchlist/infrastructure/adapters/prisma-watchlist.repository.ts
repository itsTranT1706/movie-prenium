import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { MOVIE_CARD_SELECT, toMovieCard } from '@/shared/infrastructure/prisma/movie-card.select';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { NewWatchlist, Watchlist, WatchlistChanges, WatchlistRepositoryPort } from '../../domain';

const PREVIEWS = 3;
const SEEN = { movie: VISIBLE_MOVIE };

@Injectable()
export class PrismaWatchlistRepository implements WatchlistRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByUser(userId: string, page: number, limit: number) {
    const [rows, total] = await Promise.all([
      this.prisma.watchlist.findMany({
        where: { userId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { movies: { where: SEEN } } },
          movies: { where: SEEN, take: PREVIEWS, include: { movie: { select: { posterUrl: true } } } },
        },
      }),
      this.countByUser(userId),
    ]);
    const lists = rows.map(({ _count, movies, ...list }) => ({
      ...list,
      movieCount: _count.movies,
      previewPosters: movies.flatMap(({ movie }) => movie.posterUrl ?? []),
    }));
    return { lists, total };
  }

  findById(id: string): Promise<Watchlist | null> {
    return this.prisma.watchlist.findUnique({ where: { id } });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.watchlist.count({ where: { userId } });
  }

  async isOwner(userId: string, id: string): Promise<boolean> {
    return (await this.prisma.watchlist.count({ where: { id, userId } })) > 0;
  }

  create(data: NewWatchlist): Promise<Watchlist> {
    return this.prisma.watchlist.create({ data });
  }

  update(id: string, data: WatchlistChanges): Promise<Watchlist> {
    return this.prisma.watchlist.update({ where: { id }, data });
  }

  async delete(userId: string, id: string): Promise<boolean> {
    return (await this.prisma.watchlist.deleteMany({ where: { id, userId } })).count > 0;
  }

  async findEntries(watchlistId: string, page: number, limit: number) {
    const where = { watchlistId, ...SEEN };
    const [rows, total] = await Promise.all([
      this.prisma.watchlistMovie.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { addedAt: 'desc' },
        include: { movie: { select: MOVIE_CARD_SELECT } },
      }),
      this.prisma.watchlistMovie.count({ where }),
    ]);
    return { entries: rows.map(({ movie, ...entry }) => ({ ...entry, movie: toMovieCard(movie) })), total };
  }

  countMovies(watchlistId: string): Promise<number> {
    return this.prisma.watchlistMovie.count({ where: { watchlistId } });
  }

  async addMovie(watchlistId: string, movieId: string, note?: string): Promise<boolean> {
    const data = { watchlistId, movieId, note };
    return (await this.prisma.watchlistMovie.createMany({ data, skipDuplicates: true })).count > 0;
  }

  async removeMovie(watchlistId: string, movieId: string): Promise<boolean> {
    return (await this.prisma.watchlistMovie.deleteMany({ where: { watchlistId, movieId } })).count > 0;
  }

  async findIdsContaining(userId: string, movieId: string): Promise<string[]> {
    const rows = await this.prisma.watchlistMovie.findMany({
      where: { movieId, watchlist: { userId } },
      select: { watchlistId: true },
    });
    return rows.map((row) => row.watchlistId);
  }
}
