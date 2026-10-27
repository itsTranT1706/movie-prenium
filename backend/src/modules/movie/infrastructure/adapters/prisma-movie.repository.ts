import { Injectable } from '@nestjs/common';
import { MediaType } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Movie, MovieRepositoryPort } from '../../domain';
import { rowToMovie } from './movie-row.mapper';

@Injectable()
export class PrismaMovieRepository implements MovieRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Movie | null> {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) return null;
    return this.toDomain(movie);
  }

  async findByExternalId(externalId: string): Promise<Movie | null> {
    if (
      !externalId ||
      externalId === 'undefined' ||
      externalId === 'null' ||
      externalId.trim() === ''
    ) {
      return null;
    }
    const movie = await this.prisma.movie.findFirst({ where: { externalId } });
    if (!movie) return null;
    return this.toDomain(movie);
  }

  async findBySlug(slug: string): Promise<Movie | null> {
    if (!slug || slug.trim() === '') return null;
    const movie = await this.prisma.movie.findFirst({ where: { slug } });
    if (!movie) return null;
    return this.toDomain(movie);
  }

  async findByExternalIdWithCache(externalId: string): Promise<Movie | null> {
    if (
      !externalId ||
      externalId === 'undefined' ||
      externalId === 'null' ||
      externalId.trim() === ''
    ) {
      return null;
    }
    const movie = await this.prisma.movie.findFirst({ where: { externalId } });

    if (!movie) return null;

    // Check if cache is stale (older than 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    if (movie.updatedAt < sevenDaysAgo) {
      // Cache is stale - return null so caller can refresh
      return null;
    }

    return this.toDomain(movie);
  }

  async findAll(): Promise<Movie[]> {
    const movies = await this.prisma.movie.findMany();
    return movies.map((movie) => this.toDomain(movie));
  }

  async findByGenre(genre: string): Promise<Movie[]> {
    const movies = await this.prisma.movie.findMany({
      where: { genres: { has: genre } },
    });
    return movies.map((movie) => this.toDomain(movie));
  }

  async search(query: string, limit = 20): Promise<Movie[]> {
    const movies = await this.prisma.movie.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { originalTitle: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { rating: 'desc' },
    });
    return movies.map((movie) => this.toDomain(movie));
  }

  async fetchFiltered(
    filters: any,
  ): Promise<{ movies: Movie[]; total: number }> {
    const where: any = {};

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { originalTitle: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.genre) {
      where.genres = { has: filters.genre };
    }

    if (filters.mediaType) {
      where.mediaType =
        filters.mediaType === 'movie' ? MediaType.MOVIE : MediaType.TV;
    }

    const movies = await this.prisma.movie.findMany({
      where,
      take: filters.limit || 20,
      skip: filters.offset || 0,
      orderBy: { [filters.sortBy || 'createdAt']: filters.sortOrder || 'desc' },
    });

    const total = await this.prisma.movie.count({ where });

    return {
      movies: movies.map((movie) => this.toDomain(movie)),
      total,
    };
  }

  /** Movies are written by the sync cron (MovieIngestService) only. */
  async save(_entity: Movie): Promise<Movie> {
    throw new Error('Movies are written by the sync cron only');
  }

  async delete(id: string): Promise<void> {
    await this.prisma.movie.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.movie.count({ where: { id } });
    return count > 0;
  }

  private toDomain(raw: any): Movie {
    return rowToMovie(raw);
  }
}
