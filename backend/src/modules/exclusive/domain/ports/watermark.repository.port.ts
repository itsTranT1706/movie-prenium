import type { WatermarkOwner } from '../entities/playback-record.entity';

export interface WatermarkRepositoryPort {
  findCode(userId: string): Promise<string | null>;
  /** False when another account already has this code. */
  assign(userId: string, code: string): Promise<boolean>;
  findOwner(code: string): Promise<WatermarkOwner | null>;
}

export const WATERMARK_REPOSITORY = Symbol('WATERMARK_REPOSITORY');
