import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { EXCLUSIVE_SELECT, POINTS_AT_VISIBLE_MOVIE, isExclusiveRow } from '@/shared/infrastructure/prisma/visible-movie';
import { imageForStorage, dropTmdbImageFields } from '@/shared/infrastructure/cdn/cdn.util';
import {
  ICuratedMovieRepository,
  CuratedMovie,
  CreateCuratedMovieData,
  UpdateCuratedMovieData,
} from '../../domain';

@Injectable()
export class PrismaCuratedMovieRepository implements ICuratedMovieRepository {
  constructor(private readonly prisma: PrismaService) {}

  private readonly include = {
    movie: {
      select: {
        id: true,
        title: true,
        slug: true,
        posterUrl: true,
        backdropUrl: true,
        description: true,
        rating: true,
        genres: true,
        releaseDate: true,
        duration: true,
        quality: true,
        lang: true,
        episodeCurrent: true,
        trailerUrl: true,
        originalTitle: true,
        mediaType: true,
        logoUrl: true,
        backdrops: true,
        posters: true,
        ...EXCLUSIVE_SELECT,
      },
    },
  };

  private formatData(data: any) {
    const formatted = { ...data };

    // Strip virtual fields that aren't in the DB schema
    delete formatted.movie;

    // Strip old movie-data fields — data now lives in movies table
    delete formatted.title;
    delete formatted.originalTitle;
    delete formatted.mediaType;
    delete formatted.description;
    delete formatted.posterUrl;
    delete formatted.backdropUrl;
    delete formatted.logoUrl;
    delete formatted.trailerUrl;
    delete formatted.slug;
    delete formatted.releaseDate;
    delete formatted.duration;
    delete formatted.rating;
    delete formatted.genres;
    delete formatted.quality;
    delete formatted.lang;
    delete formatted.episodeCurrent;
    delete formatted.backdrops;
    delete formatted.posters;

    return formatted;
  }

  async create(data: CreateCuratedMovieData): Promise<CuratedMovie> {
    const movie = await this.prisma.curatedMovie.create({
      data: this.formatData(data),
      include: this.include,
    });
    return this.mapToEntity(movie);
  }

  async findById(id: string): Promise<CuratedMovie | null> {
    const movie = await this.prisma.curatedMovie.findUnique({
      where: { id },
      include: this.include,
    });
    return movie ? this.mapToEntity(movie) : null;
  }

  async findByListKey(
    listKey: string,
    activeOnly?: boolean,
  ): Promise<CuratedMovie[]> {
    const movies = await this.prisma.curatedMovie.findMany({
      where: {
        listKey: {
          equals: listKey.trim(),
          mode: 'insensitive',
        },
        ...(activeOnly && { isActive: true, ...POINTS_AT_VISIBLE_MOVIE }),
      },
      orderBy: { createdAt: 'desc' },
      include: this.include,
    });
    return movies.map(this.mapToEntity);
  }

  async findPaginatedByListKey(
    listKey: string,
    activeOnly?: boolean,
    page: number = 1,
    limit?: number,
  ): Promise<{ items: CuratedMovie[]; total: number }> {
    const where = {
      listKey: {
        equals: listKey.trim(),
        mode: 'insensitive' as const,
      },
      ...(activeOnly && { isActive: true, ...POINTS_AT_VISIBLE_MOVIE }),
    };

    const args: any = {
      where,
      orderBy: { createdAt: 'desc' },
      include: this.include,
    };

    if (limit) {
      args.take = limit;
      args.skip = (page - 1) * limit;
    }

    const [movies, total] = await this.prisma.$transaction([
      this.prisma.curatedMovie.findMany(args),
      this.prisma.curatedMovie.count({ where }),
    ]);

    return {
      items: movies.map((m: any) => this.mapToEntity(m)),
      total,
    };
  }

  async findByExternalId(
    listKey: string,
    externalId: string,
  ): Promise<CuratedMovie | null> {
    const movie = await this.prisma.curatedMovie.findUnique({
      where: {
        listKey_externalId: {
          listKey,
          externalId,
        },
      },
      include: this.include,
    });
    return movie ? this.mapToEntity(movie) : null;
  }

  async findBySlug(slug: string): Promise<CuratedMovie | null> {
    const movie = await this.prisma.curatedMovie.findFirst({
      where: { movie: { slug } },
      orderBy: { updatedAt: 'desc' },
      include: this.include,
    });
    return movie ? this.mapToEntity(movie) : null;
  }

  async update(
    id: string,
    data: UpdateCuratedMovieData,
  ): Promise<CuratedMovie> {
    const existing = await this.prisma.curatedMovie.findUnique({
      where: { id },
      select: { movieId: true },
    });

    if (existing && existing.movieId) {
      const movieUpdateData: any = {};
      if (data.title !== undefined) movieUpdateData.title = data.title;
      if (data.originalTitle !== undefined) movieUpdateData.originalTitle = data.originalTitle;
      if (data.mediaType !== undefined) movieUpdateData.mediaType = data.mediaType;
      if (data.description !== undefined) movieUpdateData.description = data.description;
      if (data.posterUrl !== undefined) movieUpdateData.posterUrl = data.posterUrl;
      if (data.backdropUrl !== undefined) movieUpdateData.backdropUrl = data.backdropUrl;
      if (data.logoUrl !== undefined) movieUpdateData.logoUrl = imageForStorage('logo', data.logoUrl, data);
      if (data.trailerUrl !== undefined) movieUpdateData.trailerUrl = data.trailerUrl;
      if (data.slug !== undefined) movieUpdateData.slug = data.slug;
      if (data.releaseDate !== undefined) {
        movieUpdateData.releaseDate = data.releaseDate ? new Date(data.releaseDate) : null;
      }
      if (data.duration !== undefined) movieUpdateData.duration = data.duration;
      if (data.rating !== undefined) movieUpdateData.rating = data.rating;
      if (data.genres !== undefined) movieUpdateData.genres = data.genres;
      if (data.quality !== undefined) movieUpdateData.quality = data.quality;
      if (data.lang !== undefined) movieUpdateData.lang = data.lang;
      if (data.episodeCurrent !== undefined) movieUpdateData.episodeCurrent = data.episodeCurrent;
      if (data.backdrops !== undefined) movieUpdateData.backdrops = data.backdrops;
      if (data.posters !== undefined) movieUpdateData.posters = data.posters;

      if (Object.keys(movieUpdateData).length > 0) {
        await this.prisma.movie.update({
          where: { id: existing.movieId },
          data: dropTmdbImageFields(movieUpdateData, ['posterUrl', 'backdropUrl', 'logoUrl', 'backdrops', 'posters']),
        });
      }
    }

    const updatePayload: any = {};
    if (data.order !== undefined) updatePayload.order = data.order;
    if (data.isActive !== undefined) updatePayload.isActive = data.isActive;
    if (data.ageRating !== undefined) updatePayload.ageRating = data.ageRating;
    if (data.category !== undefined) updatePayload.category = data.category;
    if (data.externalId !== undefined) updatePayload.externalId = data.externalId;

    const movie = await this.prisma.curatedMovie.update({
      where: { id },
      data: updatePayload,
      include: this.include,
    });
    return this.mapToEntity(movie);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.curatedMovie.delete({
      where: { id },
    });
  }

  async deleteMany(ids: string[]): Promise<void> {
    await this.prisma.curatedMovie.deleteMany({
      where: {
        id: { in: ids },
      },
    });
  }

  async updateOrders(updates: { id: string; order: number }[]): Promise<void> {
    await this.prisma.$transaction(
      updates.map((update) =>
        this.prisma.curatedMovie.update({
          where: { id: update.id },
          data: { order: update.order },
        }),
      ),
    );
  }

  private mapToEntity(row: any): CuratedMovie {
    return {
      id: row.id,
      externalId: row.externalId,
      movieId: row.movieId,
      movie: row.movie ? { ...row.movie, isExclusive: isExclusiveRow(row.movie) } : undefined,
      order: row.order,
      listKey: row.listKey,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      ageRating: row.ageRating,
      category: row.category,
    };
  }
}
