import { Module } from '@nestjs/common';
import {
  USER_EVENT_REPOSITORY,
} from '../domain';
import { UserEmbeddingService } from '../application';
import { PrismaUserEventRepository } from './adapters';
import { UserEmbeddingCron } from './crons';
import { UserEventController } from './controllers';
import { UserEventListener } from './listeners/user-event.listener';

@Module({
  controllers: [UserEventController],
  providers: [
    UserEmbeddingService,
    UserEmbeddingCron,
    UserEventListener,
    {
      provide: USER_EVENT_REPOSITORY,
      useClass: PrismaUserEventRepository,
    },
  ],
  exports: [
    UserEmbeddingService,
    USER_EVENT_REPOSITORY,
  ],
})
export class UserEventModule {}
