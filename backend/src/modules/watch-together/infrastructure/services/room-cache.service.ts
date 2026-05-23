import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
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
export class RoomCacheService implements OnModuleInit {
  private redis: Redis;
  private readonly logger = new Logger(RoomCacheService.name);

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const url = this.configService.get<string>('UPSTASH_REDIS_REST_URL');
    const token = this.configService.get<string>('UPSTASH_REDIS_REST_TOKEN');

    if (!url || !token) {
      this.logger.warn('Upstash Redis credentials missing (UPSTASH_REDIS_REST_URL/TOKEN). Watch Together cache will be disabled.');
      return;
    }

    this.redis = new Redis({
      url,
      token,
    });
    this.logger.log('Upstash Redis initialized successfully');
  }

  private getRoomKey(roomId: string): string {
    return `room:state:${roomId}`;
  }

  async setRoomState(roomId: string, state: RoomSyncState): Promise<void> {
    if (!this.redis) return;
    try {
      await this.redis.set(this.getRoomKey(roomId), state, { ex: 86400 }); // TTL 24h
    } catch (error) {
      this.logger.error(`Error setting room state in cache for ${roomId}:`, error);
    }
  }

  async getRoomState(roomId: string): Promise<RoomSyncState | null> {
    if (!this.redis) return null;
    try {
      return await this.redis.get<RoomSyncState>(this.getRoomKey(roomId));
    } catch (error) {
      this.logger.error(`Error getting room state from cache for ${roomId}:`, error);
      return null;
    }
  }

  async deleteRoomState(roomId: string): Promise<void> {
    if (!this.redis) return;
    try {
      await this.redis.del(this.getRoomKey(roomId));
    } catch (error) {
      this.logger.error(`Error deleting room state from cache for ${roomId}:`, error);
    }
  }
}
