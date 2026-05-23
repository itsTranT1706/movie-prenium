import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { TopBannerRepository, TopBanner } from '../../domain';

@Injectable()
export class PrismaTopBannerRepository implements TopBannerRepository {
  constructor(private readonly prisma: PrismaService) {}

  private formatData(data: any) {
    const formatted = { ...data };
    
    // If releaseDate is a string (year only), convert to Date for Prisma
    if (typeof data.releaseDate === 'string' && data.releaseDate) {
        const year = parseInt(data.releaseDate, 10);
        if (!isNaN(year)) {
            formatted.releaseDate = new Date(year, 0, 1);
        }
    } else if (data.releaseDate === null) {
        formatted.releaseDate = null;
    }

    return formatted;
  }

  async findAll(): Promise<TopBanner[]> {
    const banners = await this.prisma.topBanner.findMany({
      orderBy: { order: 'asc' },
    });
    return banners.map(this.mapToEntity);
  }

  async findById(id: string): Promise<TopBanner | null> {
    const banner = await this.prisma.topBanner.findUnique({
      where: { id },
    });
    return banner ? this.mapToEntity(banner) : null;
  }

  async findByExternalId(externalId: string): Promise<TopBanner | null> {
    const banner = await this.prisma.topBanner.findUnique({
      where: { externalId },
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
    const releaseDate = banner.releaseDate instanceof Date 
        ? banner.releaseDate.getFullYear().toString() 
        : banner.releaseDate;

    return {
      id: banner.id,
      externalId: banner.externalId,
      slug: banner.slug,
      title: banner.title,
      originalTitle: banner.originalTitle,
      mediaType: banner.mediaType,
      description: banner.description,
      posterUrl: banner.posterUrl,
      backdropUrl: banner.backdropUrl,
      logoUrl: banner.logoUrl,
      trailerUrl: banner.trailerUrl,
      releaseDate,
      duration: banner.duration,
      rating: banner.rating,
      genres: banner.genres,
      order: banner.order,
      isActive: banner.isActive,
      quality: banner.quality,
      lang: banner.lang,
      episodeCurrent: banner.episodeCurrent,
      createdAt: banner.createdAt,
      updatedAt: banner.updatedAt,
    };
  }
}
