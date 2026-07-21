import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { USER_EVENT_REPOSITORY, UserEventRepositoryPort } from '../../domain';
import { EVENT_WEIGHTS, EVENT_WEIGHT_HALF_LIFE_DAYS } from '../../constants/event-weights';

export interface ComputeEmbeddingInput {
  userId: string;
}

@Injectable()
export class UserEmbeddingService {
  constructor(
    @Inject(USER_EVENT_REPOSITORY)
    private readonly eventRepo: UserEventRepositoryPort,
    private readonly prisma: PrismaService,
  ) {}

  async computeAndSave(input: ComputeEmbeddingInput): Promise<void> {
    const events = await this.eventRepo.findByUserId(input.userId, 90);
    if (events.length === 0) return;

    const movieIds = [...new Set(events.map((e) => e.movieId))];

    const rows = await this.prisma.$queryRawUnsafe<
      { id: string; embedding: number[] }[]
    >(
      `SELECT id, embedding FROM movies WHERE id = ANY($1) AND embedding IS NOT NULL`,
      movieIds,
    );

    if (rows.length === 0) return;

    const movieEmbeddingMap = new Map(rows.map((r) => [r.id, r.embedding]));
    const now = Date.now();
    const halfLifeMs = EVENT_WEIGHT_HALF_LIFE_DAYS * 24 * 60 * 60 * 1000;

    let totalWeighted: number[] | null = null;
    let totalWeight = 0;

    for (const event of events) {
      const emb = movieEmbeddingMap.get(event.movieId);
      if (!emb) continue;

      const decay = Math.pow(2, -(now - event.createdAt.getTime()) / halfLifeMs);
      const w = event.weight * decay;

      if (!totalWeighted) {
        totalWeighted = emb.map((v) => v * w);
      } else {
        for (let i = 0; i < emb.length; i++) {
          totalWeighted[i] += emb[i] * w;
        }
      }
      totalWeight += Math.abs(w);
    }

    if (!totalWeighted || totalWeight === 0) return;

    const mag = Math.sqrt(totalWeighted.reduce((s, v) => s + v * v, 0));
    const normalized = totalWeighted.map((v) => v / mag);

    const embeddingStr = `[${normalized.join(',')}]`;

    await this.prisma.$executeRawUnsafe(
      `UPDATE users SET "userEmbedding" = $1::vector WHERE id = $2`,
      embeddingStr,
      input.userId,
    );
  }
}
