import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserEventCreated, UserEventRepositoryPort, WeightedEvent } from '../../domain';

@Injectable()
export class PrismaUserEventRepository implements UserEventRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async add({ metadata = {}, ...event }: UserEventCreated): Promise<void> {
    await this.prisma.userEvent.create({ data: { ...event, metadata: metadata as Prisma.InputJsonObject } });
  }

  findByUser(userId: string, since: Date, take: number): Promise<WeightedEvent[]> {
    return this.prisma.userEvent.findMany({
      where: { userId, createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      take,
      select: { movieId: true, weight: true, createdAt: true },
    });
  }

  async findOutdatedUsers(): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT u.id FROM public.users u
      WHERE EXISTS (
        SELECT 1 FROM public.user_events e
        WHERE e."userId" = u.id AND (u."lastEventProcessedAt" IS NULL OR e."createdAt" > u."lastEventProcessedAt")
      )`;
    return rows.map((row) => row.id);
  }

  async findMovieVectors(movieIds: string[]): Promise<Map<string, number[]>> {
    const rows = await this.prisma.$queryRaw<{ id: string; vector: string }[]>`
      SELECT id, "embedding_768"::text AS vector FROM public.movies
      WHERE id = ANY(${movieIds}) AND "embedding_768" IS NOT NULL`;
    return new Map(rows.map(({ id, vector }) => [id, JSON.parse(vector) as number[]]));
  }

  async saveTaste(userId: string, taste: number[] | null, asOf: Date): Promise<void> {
    if (taste) {
      await this.prisma
        .$executeRaw`UPDATE public.users SET "userEmbedding" = ${JSON.stringify(taste)}::vector WHERE id = ${userId}`;
    }
    await this.prisma.user.updateMany({ where: { id: userId }, data: { lastEventProcessedAt: asOf } });
  }
}
