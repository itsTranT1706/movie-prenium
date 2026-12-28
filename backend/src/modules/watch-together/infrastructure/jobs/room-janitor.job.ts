import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RemoveStaleRoomsUseCase } from '../../application';

@Injectable()
export class RoomJanitorJob {
  private readonly logger = new Logger(RoomJanitorJob.name);

  constructor(private readonly removeStaleRooms: RemoveStaleRoomsUseCase) {}

  @Cron(CronExpression.EVERY_HOUR)
  async run(): Promise<void> {
    try {
      const removed = await this.removeStaleRooms.execute();
      if (removed) this.logger.log(`Removed ${removed} stale empty rooms`);
    } catch (error) {
      this.logger.error('Stale room cleanup failed', (error as Error).stack);
    }
  }
}
