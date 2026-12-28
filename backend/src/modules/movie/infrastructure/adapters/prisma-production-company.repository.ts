import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { IProductionCompanyRepository, ProductionCompanyRecord, ProductionCompanyWithMovies } from '../../domain';
import { LINKED_MOVIE_SELECT, toLinkedMovie } from './linked-movie.select';

@Injectable()
export class PrismaProductionCompanyRepository implements IProductionCompanyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, limit: number = 4): Promise<ProductionCompanyRecord[]> {
    if (!query) return [];
    return this.prisma.productionCompany.findMany({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      take: limit,
      orderBy: {
        name: 'asc',
      },
    });
  }

  async count(query: string): Promise<number> {
    if (!query) return 0;
    return this.prisma.productionCompany.count({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
    });
  }

  private where(query: string) {
    return query ? { name: { contains: query, mode: 'insensitive' as const } } : {};
  }

  async list(query: string, limit: number, offset: number): Promise<ProductionCompanyRecord[]> {
    return this.prisma.productionCompany.findMany({
      where: this.where(query),
      orderBy: { name: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async countMatching(query: string): Promise<number> {
    return this.prisma.productionCompany.count({ where: this.where(query) });
  }

  async findByIdOrExternalIdWithMovies(idOrExternalId: string): Promise<ProductionCompanyWithMovies | null> {
    const company = await this.prisma.productionCompany.findFirst({
      where: { OR: [{ id: idOrExternalId }, { externalId: idOrExternalId }] },
      include: { movies: { where: VISIBLE_MOVIE, orderBy: { releaseDate: 'desc' }, select: LINKED_MOVIE_SELECT } },
    });
    return company && { ...company, movies: company.movies.map(toLinkedMovie) };
  }
}
