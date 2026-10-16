import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';

/** Rooms nobody has joined for this long are garbage. */
export const STALE_EMPTY_ROOM_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class RoomJanitorService {
  private readonly logger = new Logger(RoomJanitorService.name);

  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async run(): Promise<void> {
    await this.sweep(Date.now());
  }

  async sweep(now: number): Promise<number> {
    try {
      const removed = await this.roomRepository.deleteStaleEmptyRooms(
        new Date(now - STALE_EMPTY_ROOM_MS),
      );
      if (removed > 0) this.logger.log(`Removed ${removed} stale empty rooms`);
      return removed;
    } catch (error) {
      this.logger.error('Stale room cleanup failed', error as Error);
      return 0;
    }
  }
}
