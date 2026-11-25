import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserEmbeddingService } from '../../application';
import { UserEventType } from '../../constants/event-weights';
import { USER_EVENT_CREATED } from '../../constants/user-event-payload';

@Injectable()
export class UserEventListener {
  private readonly logger = new Logger(UserEventListener.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddingService: UserEmbeddingService,
  ) {}

  @OnEvent(USER_EVENT_CREATED, { async: true })
  async handleUserEvent(payload: {
    userId: string;
    movieId: string;
    eventType: UserEventType;
    weight: number;
    metadata?: Record<string, any>;
  }) {
    try {
      this.logger.debug(
        `[UserEventListener] Processing event ${payload.eventType} for user ${payload.userId} and movie ${payload.movieId}`,
      );

      await this.prisma.userEvent.create({
        data: {
          userId: payload.userId,
          movieId: payload.movieId,
          eventType: payload.eventType,
          weight: payload.weight,
          metadata: payload.metadata || {},
        },
      });

      // Recalculate user embedding after a new event
      await this.embeddingService.computeAndSave({ userId: payload.userId });
    } catch (error: any) {
      this.logger.error(
        `[UserEventListener] Failed to process user event: ${error.message}`,
        error.stack,
      );
    }
  }
}
