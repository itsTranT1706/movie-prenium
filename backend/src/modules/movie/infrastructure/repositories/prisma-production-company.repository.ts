import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { IProductionCompanyRepository } from '../../domain/ports';
import { ProductionCompany } from '@prisma/client';

@Injectable()
export class PrismaProductionCompanyRepository implements IProductionCompanyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, limit: number = 4): Promise<ProductionCompany[]> {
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
}
