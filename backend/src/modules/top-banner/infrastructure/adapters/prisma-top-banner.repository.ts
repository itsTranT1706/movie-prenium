import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { TopBannerRepository, TopBanner } from '../../domain';
import { POINTS_AT_VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { dropTmdbImageFields } from '@/shared/infrastructure/cdn/cdn.util';

@Injectable()
export class PrismaTopBannerRepository implements TopBannerRepository {
  constructor(private readonly prisma: PrismaService) {}

  private formatData(data: any) {
    const formatted = { ...data };

    // Strip virtual fields that aren't in the DB schema
    delete formatted.movie;

    // If releaseDate is a string (year only), convert to Date for Prisma
    if (typeof data.releaseDate === 'string' && data.releaseDate) {
      const year = parseInt(data.releaseDate, 10);
      if (!isNaN(year)) {
        formatted.releaseDate = new Date(year, 0, 1);
      }
    } else if (data.releaseDate === null) {
      formatted.releaseDate = null;
    }

    // The database stores our own image paths only: a TMDB link is dropped (the column is left untouched).
    return dropTmdbImageFields(formatted, ['posterUrl', 'backdropUrl', 'logoUrl']);
  }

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
      },
    },
  };

  async findAll(options: { visibleOnly?: boolean } = {}): Promise<TopBanner[]> {
    const banners = await this.prisma.topBanner.findMany({
      where: options.visibleOnly ? POINTS_AT_VISIBLE_MOVIE : {},
      orderBy: { order: 'asc' },
      include: this.include,
    });
    return banners.map(this.mapToEntity);
  }

  async findById(id: string): Promise<TopBanner | null> {
    const banner = await this.prisma.topBanner.findUnique({
      where: { id },
      include: this.include,
    });
    return banner ? this.mapToEntity(banner) : null;
  }

  async findByExternalId(externalId: string): Promise<TopBanner | null> {
    const banner = await this.prisma.topBanner.findUnique({
      where: { externalId },
      include: this.include,
    });
    return banner ? this.mapToEntity(banner) : null;
  }

  async create(
    data: Omit<TopBanner, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<TopBanner> {
    const banner = await this.prisma.topBanner.create({
      data: this.formatData(data),
    });
    return this.mapToEntity(banner);
  }

  async update(id: string, data: Partial<TopBanner>): Promise<TopBanner> {
    const banner = await this.prisma.topBanner.update({
      where: { id },
      data: this.formatData(data),
    });
    return this.mapToEntity(banner);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.topBanner.delete({
      where: { id },
    });
  }

  private mapToEntity(banner: any): TopBanner {
    // Convert Date to string (Year only) for Domain Entity
    const releaseDate =
      banner.releaseDate instanceof Date
        ? banner.releaseDate.getFullYear().toString()
        : banner.releaseDate;

    // If movieId is set, prefer data from the movies table
    const movie = banner.movie;

    return {
      id: banner.id,
      externalId: banner.externalId,
      slug: banner.slug,
      movieId: banner.movieId,
      movie: movie || undefined,
      title: movie?.title || banner.title,
      originalTitle: movie?.originalTitle || banner.originalTitle,
      mediaType: movie?.mediaType || banner.mediaType,
      description: movie?.description || banner.description,
      posterUrl: banner.posterUrl || movie?.posterUrl,
      backdropUrl: banner.backdropUrl || movie?.backdropUrl,
      logoUrl: banner.logoUrl,
      trailerUrl: movie?.trailerUrl || banner.trailerUrl,
      releaseDate: movie?.releaseDate
        ? movie.releaseDate instanceof Date
          ? movie.releaseDate.getFullYear().toString()
          : String(movie.releaseDate)
        : releaseDate,
      duration: movie?.duration || banner.duration,
      rating: movie?.rating ?? banner.rating,
      genres: movie?.genres || banner.genres,
      order: banner.order,
      isActive: banner.isActive,
      quality: movie?.quality || banner.quality,
      lang: movie?.lang || banner.lang,
      episodeCurrent: movie?.episodeCurrent || banner.episodeCurrent,
      createdAt: banner.createdAt,
      updatedAt: banner.updatedAt,
    };
  }
}
