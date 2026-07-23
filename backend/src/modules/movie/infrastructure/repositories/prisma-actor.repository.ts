import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { IActorRepository } from '../../domain/ports';

@Injectable()
export class PrismaActorRepository implements IActorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, limit: number = 4): Promise<any[]> {
    if (!query) return [];
    return this.prisma.$queryRaw<any[]>`
      SELECT * FROM public.actors
      WHERE unaccent(name) % unaccent(${query})
         OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${query}))
      ORDER BY
        CASE WHEN unaccent(name) % unaccent(${query}) THEN 0 ELSE 1 END,
        similarity(unaccent(name), unaccent(${query})) DESC,
        name ASC
      LIMIT ${limit}
    `;
  }

  async count(query: string): Promise<number> {
    if (!query) return 0;
    const [result] = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count FROM public.actors
      WHERE unaccent(name) % unaccent(${query})
         OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${query}))
    `;
    return Number(result?.count ?? 0);
  }
}
