import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import {
  IActorRepository,
  ActorRecord,
  ActorWithMovies,
  ActorMoviesOptions,
} from '../../domain/ports';

@Injectable()
export class PrismaActorRepository implements IActorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(
    query: string,
    limit: number = 4,
    offset: number = 0,
  ): Promise<ActorRecord[]> {
    if (!query) return [];
    return this.prisma.$queryRaw<ActorRecord[]>`
      SELECT * FROM public.actors
      WHERE unaccent(name) % unaccent(${query})
         OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${query}))
      ORDER BY
        CASE WHEN unaccent(name) % unaccent(${query}) THEN 0 ELSE 1 END,
        similarity(unaccent(name), unaccent(${query})) DESC,
        name ASC
      LIMIT ${limit} OFFSET ${offset}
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

  async list(limit: number, offset: number): Promise<ActorRecord[]> {
    return this.prisma.actor.findMany({
      orderBy: { name: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async countAll(): Promise<number> {
    return this.prisma.actor.count();
  }

  async findByExternalIdWithMovies(
    externalId: string,
    options: ActorMoviesOptions = {},
  ): Promise<ActorWithMovies | null> {
    return this.prisma.actor.findUnique({
      where: { externalId },
      include: {
        movies: {
          ...(options.provider ? { where: { provider: options.provider } } : {}),
          ...(options.newestFirst
            ? { orderBy: { releaseDate: 'desc' as const } }
            : {}),
        },
      },
    });
  }
}
