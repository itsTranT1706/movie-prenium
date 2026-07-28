import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';

@Injectable()
export class QdrantService implements OnModuleInit {
  private readonly logger = new Logger(QdrantService.name);
  private client: QdrantClient;
  private readonly collectionName = 'movie_embeddings';
  private ready = false;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('QDRANT_URL');
    const apiKey = this.configService.get<string>('QDRANT_API_KEY');

    if (url && apiKey) {
      this.client = new QdrantClient({ url, apiKey });
    } else {
      this.logger.warn('Qdrant not configured, semantic search disabled');
    }
  }

  async onModuleInit() {
    if (!this.client) return;
    try {
      const collections = await this.client.getCollections();
      const exists = collections.collections.some(
        (c) => c.name === this.collectionName,
      );
      if (!exists) {
        await this.client.createCollection(this.collectionName, {
          vectors: { size: 768, distance: 'Cosine' },
        });
        this.logger.log(`Created collection: ${this.collectionName}`);
      }
      this.ready = true;
      this.logger.log('Qdrant connected');
    } catch (error) {
      this.logger.error(`Qdrant init failed: ${error.message}`);
    }
  }

  async upsertPoints(points: { id: string; vector: number[]; payload?: Record<string, unknown> }[]) {
    if (!this.ready) return;
    await this.client.upsert(this.collectionName, {
      points: points.map((p) => ({
        id: p.id,
        vector: p.vector,
        payload: p.payload ?? {},
      })),
    });
  }

  async search(queryVector: number[], limit = 10): Promise<{ id: string; score: number }[]> {
    if (!this.ready) return [];
    const result = await this.client.search(this.collectionName, {
      vector: queryVector,
      limit,
      with_payload: false,
    });
    return result.map((r) => ({ id: String(r.id), score: r.score ?? 0 }));
  }

  async getVector(id: string): Promise<number[] | null> {
    if (!this.ready) return null;
    const result = await this.client.retrieve(this.collectionName, {
      ids: [id],
      with_vector: true,
    });
    return result[0]?.vector as number[] ?? null;
  }

  async count(): Promise<number> {
    if (!this.ready) return 0;
    const result = await this.client.count(this.collectionName);
    return result.count ?? 0;
  }
}
