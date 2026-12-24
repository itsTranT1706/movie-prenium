import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { Watchlist, WatchlistRepositoryPort } from '../../domain';
import { MOVIE_CARD_SELECT } from '../../../../shared/infrastructure/prisma/movie-card.select';

@Injectable()
export class PrismaWatchlistRepository implements WatchlistRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Watchlist | null> {
    const list = await this.prisma.watchlist.findUnique({
      where: { id },
      include: {
        movies: {
          where: { movie: VISIBLE_MOVIE },
          include: {
            movie: { select: MOVIE_CARD_SELECT },
          },
        },
      },
    });
    if (!list) return null;
    return this.toDomain(list);
  }

  async findAll(): Promise<Watchlist[]> {
    const lists = await this.prisma.watchlist.findMany({
      include: {
        movies: {
          where: { movie: VISIBLE_MOVIE },
          include: {
            movie: { select: MOVIE_CARD_SELECT },
          },
        },
      },
    });
    return lists.map((list) => this.toDomain(list));
  }

  async findByUserId(
    userId: string,
    skip?: number,
    take?: number,
  ): Promise<Watchlist[]> {
    const lists = await this.prisma.watchlist.findMany({
      where: { userId },
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        movies: {
          where: { movie: VISIBLE_MOVIE },
          include: {
            movie: { select: MOVIE_CARD_SELECT },
          },
        },
      },
    });
    return lists.map((list) => this.toDomain(list));
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.watchlist.count({
      where: { userId },
    });
  }

  async findByIdAndUser(id: string, userId: string): Promise<Watchlist | null> {
    const list = await this.prisma.watchlist.findFirst({
      where: { id, userId },
      include: {
        movies: {
          where: { movie: VISIBLE_MOVIE },
          include: {
            movie: { select: MOVIE_CARD_SELECT },
          },
        },
      },
    });
    if (!list) return null;
    return this.toDomain(list);
  }

  async findPublicById(id: string): Promise<Watchlist | null> {
    const list = await this.prisma.watchlist.findFirst({
      where: { id, isPublic: true },
      include: {
        movies: {
          where: { movie: VISIBLE_MOVIE },
          include: {
            movie: { select: MOVIE_CARD_SELECT },
          },
        },
      },
    });
    if (!list) return null;
    return this.toDomain(list);
  }

  async save(entity: Watchlist): Promise<Watchlist> {
    const list = await this.prisma.watchlist.upsert({
      where: { id: entity.id },
      update: {
        name: entity.name,
        description: entity.description,
        isPublic: entity.isPublic,
        coverImage: entity.coverImage,
      },
      create: {
        id: entity.id,
        userId: entity.userId,
        name: entity.name,
        description: entity.description,
        isPublic: entity.isPublic,
        coverImage: entity.coverImage,
      },
      include: {
        movies: {
          where: { movie: VISIBLE_MOVIE },
          include: {
            movie: { select: MOVIE_CARD_SELECT },
          },
        },
      },
    });
    return this.toDomain(list);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.watchlist.delete({
      where: { id },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.watchlist.count({
      where: { id },
    });
    return count > 0;
  }

  // Movie operations
  async addMovie(
    watchlistId: string,
    movieId: string,
    note?: string,
  ): Promise<void> {
    await this.prisma.watchlistMovie.create({
      data: {
        watchlistId,
        movieId,
        note,
      },
    });
  }

  async removeMovie(watchlistId: string, movieId: string): Promise<void> {
    await this.prisma.watchlistMovie.delete({
      where: {
        watchlistId_movieId: {
          watchlistId,
          movieId,
        },
      },
    });
  }

  async isMovieInWatchlist(
    watchlistId: string,
    movieId: string,
  ): Promise<boolean> {
    const count = await this.prisma.watchlistMovie.count({
      where: {
        watchlistId,
        movieId,
      },
    });
    return count > 0;
  }

  async countMoviesInWatchlist(watchlistId: string): Promise<number> {
    return this.prisma.watchlistMovie.count({
      where: { watchlistId, movie: VISIBLE_MOVIE },
    });
  }

  async getMoviesInWatchlist(
    watchlistId: string,
    skip?: number,
    take?: number,
  ): Promise<any[]> {
    const movies = await this.prisma.watchlistMovie.findMany({
      where: { watchlistId, movie: VISIBLE_MOVIE },
      skip,
      take,
      orderBy: { addedAt: 'desc' },
      include: {
        movie: { select: MOVIE_CARD_SELECT },
      },
    });
    return movies;
  }

  async findWatchlistsContainingMovie(
    userId: string,
    movieId: string,
  ): Promise<string[]> {
    const records = await this.prisma.watchlistMovie.findMany({
      where: {
        movieId,
        watchlist: {
          userId,
        },
      },
      select: {
        watchlistId: true,
      },
    });
    return records.map((r) => r.watchlistId);
  }

  private toDomain(raw: any): Watchlist {
    return Watchlist.create(raw.id, {
      userId: raw.userId,
      name: raw.name,
      description: raw.description,
      isPublic: raw.isPublic,
      coverImage: raw.coverImage,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      movies: raw.movies
        ? raw.movies.map((m: any) => ({
            id: m.id,
            watchlistId: m.watchlistId,
            movieId: m.movieId,
            note: m.note,
            addedAt: m.addedAt,
            movie: m.movie,
          }))
        : [],
    });
  }
}
