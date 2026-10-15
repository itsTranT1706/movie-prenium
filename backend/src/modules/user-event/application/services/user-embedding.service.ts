import { Inject, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { USER_EVENT_REPOSITORY, UserEventRepositoryPort } from '../../domain';
import { EVENT_WEIGHTS, EVENT_WEIGHT_HALF_LIFE_DAYS } from '../../constants/event-weights';

export interface ComputeEmbeddingInput {
  userId: string;
}

@Injectable()
export class UserEmbeddingService {
  private readonly logger = new Logger(UserEmbeddingService.name);

  constructor(
    @Inject(USER_EVENT_REPOSITORY)
    private readonly eventRepo: UserEventRepositoryPort,
    private readonly prisma: PrismaService,
  ) {}

  async computeAndSave(input: ComputeEmbeddingInput): Promise<void> {
    this.logger.debug(`Bắt đầu tính toán cho user: ${input.userId}`);
    const events = await this.eventRepo.findByUserId(input.userId, 90);
    this.logger.debug(`Tìm thấy ${events.length} events cho user này.`);
    if (events.length === 0) return;

    const movieIds = [...new Set(events.map((e) => e.movieId))];
    this.logger.debug(`Có ${movieIds.length} phim unique`);

    const rows = await this.prisma.$queryRawUnsafe<
      { id: string; embedding_768: string | number[] }[]
    >(
      `SELECT id, "embedding_768"::text FROM movies WHERE id = ANY($1) AND embedding_768 IS NOT NULL`,
      movieIds,
    );
    this.logger.debug(`Tìm thấy ${rows.length} phim có embedding_768 trong DB.`);

    if (rows.length === 0) return;

    // Parse the vector from text string [val, val, ...]
    const parsedRows = rows.map(r => ({
      id: r.id,
      embedding: typeof r.embedding_768 === 'string' 
          ? JSON.parse(r.embedding_768) 
          : r.embedding_768
    }));

    const movieEmbeddingMap = new Map(parsedRows.map((r) => [r.id, r.embedding]));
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
        totalWeighted = emb.map((v: number) => v * w);
      } else {
        for (let i = 0; i < emb.length; i++) {
          totalWeighted[i] += emb[i] * w;
        }
      }
      totalWeight += Math.abs(w);
    }

    this.logger.debug(`Đã tính xong totalWeighted, array length: ${totalWeighted?.length}`);

    if (!totalWeighted || totalWeight === 0) {
      this.logger.debug(`Không thể tính totalWeighted hoặc weight = 0. Hủy.`);
      return;
    }

    const mag = Math.sqrt(totalWeighted.reduce((s, v) => s + v * v, 0));
    const normalized = totalWeighted.map((v) => v / mag);

    const embeddingStr = `[${normalized.join(',')}]`;
    this.logger.debug(`Bắt đầu update DB với vector size: ${normalized.length}`);

    try {
      await this.prisma.$executeRawUnsafe(
        `UPDATE users SET "userEmbedding" = $1::vector WHERE id = $2`,
        embeddingStr,
        input.userId,
      );
      this.logger.debug(`Update DB thành công!`);
    } catch (e: any) {
      this.logger.error(`Lỗi khi update embedding: ${e.message}`);
    }
  }
}
