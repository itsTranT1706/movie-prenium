import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';
import { EMBEDDING_SIZE, MovieVectorsPort } from '../../domain';

const COLLECTION = 'movie_embeddings';

@Injectable()
export class QdrantService implements MovieVectorsPort, OnModuleInit {
  private readonly logger = new Logger(QdrantService.name);
  private readonly client: QdrantClient | null;
  private ready = false;

  constructor(config: ConfigService) {
    const url = config.get<string>('QDRANT_URL');
    const apiKey = config.get<string>('QDRANT_API_KEY');
    this.client = url && apiKey ? new QdrantClient({ url, apiKey, checkCompatibility: false }) : null;
    if (!this.client) this.logger.warn('Qdrant not configured, semantic search disabled');
  }

  get available(): boolean {
    return this.ready;
  }

  async onModuleInit(): Promise<void> {
    if (!this.client) return;
    try {
      const { exists } = await this.client.collectionExists(COLLECTION);
      if (!exists) {
        await this.client.createCollection(COLLECTION, { vectors: { size: EMBEDDING_SIZE, distance: 'Cosine' } });
        this.logger.log(`Created collection: ${COLLECTION}`);
      }
      this.ready = true;
    } catch (error) {
      this.logger.error('Qdrant init failed', (error as Error).stack);
    }
  }

  async upsertPoints(points: { id: string; vector: number[] }[]): Promise<void> {
    if (!this.client || !this.ready) return;
    await this.client.upsert(COLLECTION, { points });
  }

  async search(vector: number[], limit: number): Promise<{ id: string; score: number }[]> {
    if (!this.client || !this.ready) return [];
    const { points } = await this.client.query(COLLECTION, { query: vector, limit, with_payload: false });
    return points.map((p) => ({ id: String(p.id), score: p.score }));
  }

  async getVector(id: string): Promise<number[] | null> {
    if (!this.client || !this.ready) return null;
    const [point] = await this.client.retrieve(COLLECTION, { ids: [id], with_vector: true });
    return (point?.vector as number[] | undefined) ?? null;
  }
}
