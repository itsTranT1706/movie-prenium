import { Injectable } from '@nestjs/common';
import { MediaType } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Movie, MovieRepositoryPort } from '../../domain';

@Injectable()
export class PrismaMovieRepository implements MovieRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Movie | null> {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) return null;
    return this.toDomain(movie);
  }

  async findByExternalId(externalId: string): Promise<Movie | null> {
    if (!externalId || externalId === 'undefined' || externalId === 'null' || externalId.trim() === '') {
      return null;
    }
    const movie = await this.prisma.movie.findUnique({ where: { externalId } });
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
    if (!externalId || externalId === 'undefined' || externalId === 'null' || externalId.trim() === '') {
      return null;
    }
    const movie = await this.prisma.movie.findUnique({ where: { externalId } });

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

  async save(entity: Movie): Promise<Movie> {
    const rawExternalId =
      entity.externalId &&
      entity.externalId !== 'undefined' &&
      entity.externalId !== 'null' &&
      entity.externalId.trim() !== ''
        ? entity.externalId
        : null;

    // Strictly validate externalId: must be numeric (TMDB ID)
    const externalId = (rawExternalId && /^\d+$/.test(rawExternalId)) ? rawExternalId : null;

    // Check if movie already exists in cache (first by externalId if present, then by slug)
    let existing: any = null;
    if (externalId) {
      existing = await this.prisma.movie.findUnique({
        where: { externalId },
      });
    } else if (entity.slug) {
      existing = await this.prisma.movie.findFirst({
        where: { slug: entity.slug },
      });
    }

    const data = {
      externalId,
      // Preserve existing slug if new one is not available
      slug: entity.slug || existing?.slug || undefined,
      title: entity.title,
      originalTitle: entity.originalTitle,
      mediaType: entity.mediaType === 'movie' ? MediaType.MOVIE : MediaType.TV,
      // Preserve existing description if new one is empty
      description: entity.description || existing?.description || undefined,
      posterUrl: entity.posterUrl,
      backdropUrl: entity.backdropUrl,
      logoUrl: entity.logoUrl,
      backdrops: entity.backdrops || [],
      posters: entity.posters || [],
      // Smart merge: Only update trailerUrl if new value is not null
      // This prevents list API (without trailer) from overwriting detail API (with trailer)
      trailerUrl:
        entity.trailerUrl !== null
          ? entity.trailerUrl
          : existing?.trailerUrl || null,
      releaseDate: entity.releaseDate,
      duration: entity.duration,
      rating: entity.rating,
      genres: entity.genres,
      provider: entity.provider,
      streamUrl: entity.streamUrl,
      status: entity.status,
    };

    let movie;
    if (existing) {
      // Update existing movie
      movie = await this.prisma.movie.update({
        where: { id: existing.id },
        data,
      });
    } else {
      // Create new movie
      movie = await this.prisma.movie.create({
        data: { id: entity.id, ...data },
      });
    }

    return this.toDomain(movie, entity);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.movie.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.movie.count({ where: { id } });
    return count > 0;
  }

  private toDomain(raw: any, ephemeralEntity?: Movie): Movie {
    return Movie.create(raw.id, {
      externalId: raw.externalId,
      slug: raw.slug || undefined,
      title: raw.title,
      originalTitle: raw.originalTitle,
      mediaType: raw.mediaType === MediaType.TV ? 'tv' : 'movie',
      description: raw.description,
      posterUrl: raw.posterUrl,
      backdropUrl: raw.backdropUrl,
      logoUrl: raw.logoUrl || undefined,
      backdrops: raw.backdrops,
      posters: raw.posters,
      trailerUrl: raw.trailerUrl,
      releaseDate: raw.releaseDate,
      duration: raw.duration,
      rating: raw.rating,
      genres: raw.genres,
      provider: raw.provider,
      streamUrl: raw.streamUrl,
      status: raw.status || undefined,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      // Map ephemeral fields from memory if provided (since they are not in DB)
      quality: ephemeralEntity?.quality,
      lang: ephemeralEntity?.lang,
      episodeCurrent: ephemeralEntity?.episodeCurrent,
      cast: ephemeralEntity?.cast,
      director: ephemeralEntity?.director,
      country: ephemeralEntity?.country,
      imdbId: raw.imdbId,
      originalLanguage: raw.originalLanguage || ephemeralEntity?.originalLanguage,
    });
  }
}
