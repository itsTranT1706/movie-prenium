import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { IActorRepository, ActorRecord, ActorWithMovies, ActorMoviesOptions, ActorUpsertInput } from '../../domain';
import { LINKED_MOVIE_SELECT, toLinkedMovie } from './linked-movie.select';

@Injectable()
export class PrismaActorRepository implements IActorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, limit: number = 4, offset: number = 0): Promise<ActorRecord[]> {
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
    const actor = await this.prisma.actor.findUnique({
      where: { externalId },
      include: {
        movies: {
          where: { provider: options.provider, ...VISIBLE_MOVIE },
          orderBy: options.newestFirst ? { releaseDate: 'desc' } : undefined,
          select: LINKED_MOVIE_SELECT,
        },
      },
    });
    return actor && { ...actor, movies: actor.movies.map(toLinkedMovie) };
  }

  async findByExternalId(externalId: string): Promise<ActorRecord | null> {
    return this.prisma.actor.findUnique({ where: { externalId } });
  }

  async upsertByExternalId(input: ActorUpsertInput): Promise<ActorRecord> {
    const { externalId, name, profileUrl, knownForDepartment } = input;
    return this.prisma.actor.upsert({
      where: { externalId },
      update: {
        name,
        ...(profileUrl ? { profileUrl } : {}), // a failed re-host must not wipe an existing photo
        knownForDepartment,
      },
      create: {
        externalId,
        name,
        profileUrl,
        knownForDepartment,
        alternativeNames: [],
      },
    });
  }

  async setMovies(actorId: string, movieIds: string[]): Promise<void> {
    await this.prisma.actor.update({
      where: { id: actorId },
      data: { movies: { set: movieIds.map((id) => ({ id })) } },
    });
  }

  async deleteAll(): Promise<number> {
    return (await this.prisma.actor.deleteMany({})).count;
  }
}
