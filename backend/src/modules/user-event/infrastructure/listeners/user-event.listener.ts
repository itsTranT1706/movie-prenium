import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { RecordUserEventUseCase } from '../../application';
import { USER_EVENT_CREATED, UserEventCreated } from '../../domain';

@Injectable()
export class UserEventListener {
  private readonly logger = new Logger(UserEventListener.name);

  constructor(private readonly record: RecordUserEventUseCase) {}

  @OnEvent(USER_EVENT_CREATED, { async: true })
  async onCreated(event: UserEventCreated): Promise<void> {
    try {
      await this.record.execute(event);
    } catch (error) {
      this.logger.error(`Could not record ${event.eventType} of user ${event.userId}`, (error as Error).stack);
    }
  }
}
