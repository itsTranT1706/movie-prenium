import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { MOVIE_CARD_SELECT, toMovieCard } from '@/shared/infrastructure/prisma/movie-card.select';
import { POINTS_AT_VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { NewTopBanner, TopBanner, TopBannerChanges, TopBannerRepositoryPort } from '../../domain';

const WITH_MOVIE = { movie: { select: MOVIE_CARD_SELECT } } satisfies Prisma.TopBannerInclude;
type Row = Prisma.TopBannerGetPayload<{ include: typeof WITH_MOVIE }>;

const toEntity = ({ movie, backdrops: _b, posters: _p, ...banner }: Row): TopBanner => ({
  ...banner,
  movie: movie ? toMovieCard(movie) : undefined,
});

@Injectable()
export class PrismaTopBannerRepository implements TopBannerRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ visibleOnly }: { visibleOnly: boolean }): Promise<TopBanner[]> {
    const rows = await this.prisma.topBanner.findMany({
      where: visibleOnly ? { isActive: true, ...POINTS_AT_VISIBLE_MOVIE } : {},
      orderBy: { order: 'asc' },
      include: WITH_MOVIE,
    });
    return rows.map(toEntity);
  }

  async findById(id: string): Promise<TopBanner | null> {
    const row = await this.prisma.topBanner.findUnique({ where: { id }, include: WITH_MOVIE });
    return row && toEntity(row);
  }

  async existsByExternalId(externalId: string): Promise<boolean> {
    return (await this.prisma.topBanner.count({ where: { externalId } })) > 0;
  }

  async create(data: NewTopBanner): Promise<TopBanner> {
    return toEntity(await this.prisma.topBanner.create({ data, include: WITH_MOVIE }));
  }

  async update(id: string, data: TopBannerChanges): Promise<TopBanner> {
    return toEntity(await this.prisma.topBanner.update({ where: { id }, data, include: WITH_MOVIE }));
  }

  async delete(id: string): Promise<boolean> {
    return (await this.prisma.topBanner.deleteMany({ where: { id } })).count > 0;
  }

  async updateOrder(ids: string[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, order) => this.prisma.topBanner.updateMany({ where: { id }, data: { order } })),
    );
  }
}
