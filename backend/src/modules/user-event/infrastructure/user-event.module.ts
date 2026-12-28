import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { RecordUserEventUseCase, UpdateTasteUseCase } from '../application';
import { USER_EVENT_REPOSITORY } from '../domain';
import { PrismaUserEventRepository } from './adapters/prisma-user-event.repository';
import { UserEventController } from './controllers/user-event.controller';
import { UpdateTastesJob } from './jobs/update-tastes.job';
import { UserEventListener } from './listeners/user-event.listener';

@Module({
  imports: [MovieModule],
  controllers: [UserEventController],
  providers: [
    RecordUserEventUseCase,
    UpdateTasteUseCase,
    UpdateTastesJob,
    UserEventListener,
    { provide: USER_EVENT_REPOSITORY, useClass: PrismaUserEventRepository },
  ],
})
export class UserEventModule {}
