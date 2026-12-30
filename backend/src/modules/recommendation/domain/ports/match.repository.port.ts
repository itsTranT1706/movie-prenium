import type { LikedMovie, MatchSubject } from '../entities/match.entity';

export interface MatchRepositoryPort {
  /** By id or slug. Null for a movie that users may not open. */
  findMovie(reference: string): Promise<MatchSubject | null>;
  /** The newest [limit] movies that a user finished or likes, without those they rated as poor. */
  findLiked(userId: string, limit: number): Promise<LikedMovie[]>;
  /** Movies without a vector are missing from the answer. */
  findVectors(movieIds: string[]): Promise<Map<string, number[]>>;
  /** Vectors of [size] movies picked at random. */
  sampleVectors(size: number): Promise<number[][]>;
}

export const MATCH_REPOSITORY = Symbol('MATCH_REPOSITORY');
