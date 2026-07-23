import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { IActorRepository } from '../../domain/ports';

@Injectable()
export class PrismaActorRepository implements IActorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, limit: number = 4): Promise<any[]> {
    if (!query) return [];
    const searchPattern = `%${query}%`;
    return this.prisma.$queryRaw<any[]>`
      SELECT * FROM public.actors
      WHERE name ILIKE ${searchPattern}
         OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE alt ILIKE ${searchPattern})
      ORDER BY name ASC
      LIMIT ${limit}
    `;
  }

  async count(query: string): Promise<number> {
    if (!query) return 0;
    const searchPattern = `%${query}%`;
    const [result] = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count FROM public.actors
      WHERE name ILIKE ${searchPattern}
         OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE alt ILIKE ${searchPattern})
    `;
    return Number(result?.count ?? 0);
  }
}
