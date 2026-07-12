import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { ConfigService } from '@nestjs/config';

export interface RoomSyncState {
  state: 'playing' | 'paused';
  videoTime: number;
  serverTime: number;
  playbackRate: number;
  currentEpisode?: number;
  serverIndex?: number;
}

@Injectable()
export class RoomCacheService implements OnModuleInit, OnModuleDestroy {
  private redis: Redis;
  private readonly logger = new Logger(RoomCacheService.name);

  // L1 In-Memory Cache
  private localCache = new Map<string, RoomSyncState>();
  private dirtyKeys = new Set<string>();
  private flushInterval: NodeJS.Timeout;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const url = this.configService.get<string>('UPSTASH_REDIS_REST_URL');
    const token = this.configService.get<string>('UPSTASH_REDIS_REST_TOKEN');

    if (!url || !token) {
      this.logger.warn(
        'Upstash Redis credentials missing (UPSTASH_REDIS_REST_URL/TOKEN). L2 backup cache will be disabled.',
      );
    } else {
      this.redis = new Redis({ url, token });
      this.logger.log('Upstash Redis initialized successfully');
    }

    // Set up periodic flush to Upstash (every 15 seconds)
    this.flushInterval = setInterval(() => this.flushAllDirtyKeys(), 15000);
  }

  async onModuleDestroy() {
    if (this.flushInterval) clearInterval(this.flushInterval);
    await this.flushAllDirtyKeys(); // Final flush before shutdown
  }

  private getRoomKey(roomId: string): string {
    return `room:state:${roomId}`;
  }

  async setRoomState(roomId: string, state: RoomSyncState): Promise<void> {
    // 1. Update L1 Memory Cache (Synchronous, 0ms latency)
    this.localCache.set(roomId, state);
    this.dirtyKeys.add(roomId);
  }

  async getRoomState(roomId: string): Promise<RoomSyncState | null> {
    // 1. Read from L1 Memory Cache first
    if (this.localCache.has(roomId)) {
      return this.localCache.get(roomId) || null;
    }

    // 2. Fallback to L2 Upstash Redis if L1 misses
    if (!this.redis) return null;
    try {
      const state = await this.redis.get<RoomSyncState>(
        this.getRoomKey(roomId),
      );
      if (state) {
        // Populate L1 cache on miss
        this.localCache.set(roomId, state);
      }
      return state;
    } catch (error) {
      this.logger.error(
        `Error getting room state from cache for ${roomId}:`,
        error,
      );
      return null;
    }
  }

  async flushToUpstash(roomId: string): Promise<void> {
    if (!this.redis || !this.localCache.has(roomId)) {
      this.dirtyKeys.delete(roomId);
      return;
    }

    try {
      const state = this.localCache.get(roomId);
      await this.redis.set(this.getRoomKey(roomId), state, { ex: 86400 }); // TTL 24h
      this.dirtyKeys.delete(roomId);
    } catch (error) {
      this.logger.error(
        `Error flushing room state to cache for ${roomId}:`,
        error,
      );
    }
  }

  private async flushAllDirtyKeys(): Promise<void> {
    if (this.dirtyKeys.size === 0 || !this.redis) return;

    // Make a copy of keys to flush, and clear the set
    const keysToFlush = Array.from(this.dirtyKeys);
    this.dirtyKeys.clear();

    const pipeline = this.redis.pipeline();
    let count = 0;

    for (const roomId of keysToFlush) {
      const state = this.localCache.get(roomId);
      if (state) {
        pipeline.set(this.getRoomKey(roomId), state, { ex: 86400 });
        count++;
      }
    }

    if (count > 0) {
      try {
        await pipeline.exec();
        // this.logger.debug(`Flushed ${count} room states to Upstash L2 cache`);
      } catch (error) {
        this.logger.error(
          'Error flushing pipeline to Upstash L2 cache:',
          error,
        );
        // Add back to dirty set on failure
        keysToFlush.forEach((key) => this.dirtyKeys.add(key));
      }
    }
  }

  async deleteRoomState(roomId: string): Promise<void> {
    // Delete from L1
    this.localCache.delete(roomId);
    this.dirtyKeys.delete(roomId);

    // Delete from L2
    if (!this.redis) return;
    try {
      await this.redis.del(this.getRoomKey(roomId));
    } catch (error) {
      this.logger.error(
        `Error deleting room state from cache for ${roomId}:`,
        error,
      );
    }
  }
}
