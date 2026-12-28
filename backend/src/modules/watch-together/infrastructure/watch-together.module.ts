import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/infrastructure/auth.module';
import {
  ChangeEpisodeUseCase,
  CloseRoomUseCase,
  CreateRoomUseCase,
  GetMyRoomsUseCase,
  GetPublicRoomsUseCase,
  GetRoomUseCase,
  JoinRoomUseCase,
  RemoveStaleRoomsUseCase,
  RoomAccessService,
  RoomSeating,
  RoomTimelines,
  SendChatMessageUseCase,
} from '../application';
import { ROOM_REPOSITORY, TIMELINE_STORE, VOICE_TOKENS } from '../domain';
import { AgoraVoiceTokens } from './adapters/agora-voice-tokens';
import { PrismaRoomRepository } from './adapters/prisma-room.repository';
import { RedisTimelineStore } from './adapters/redis-timeline-store';
import { WatchTogetherController } from './controllers/watch-together.controller';
import { WatchTogetherGateway } from './gateways/watch-together.gateway';
import { FlushTimelinesJob } from './jobs/flush-timelines.job';
import { RoomJanitorJob } from './jobs/room-janitor.job';

@Module({
  imports: [AuthModule],
  controllers: [WatchTogetherController],
  providers: [
    WatchTogetherGateway,
    CreateRoomUseCase,
    GetPublicRoomsUseCase,
    GetMyRoomsUseCase,
    GetRoomUseCase,
    CloseRoomUseCase,
    JoinRoomUseCase,
    ChangeEpisodeUseCase,
    SendChatMessageUseCase,
    RemoveStaleRoomsUseCase,
    RoomAccessService,
    RoomSeating,
    RoomTimelines,
    FlushTimelinesJob,
    RoomJanitorJob,
    { provide: ROOM_REPOSITORY, useClass: PrismaRoomRepository },
    { provide: TIMELINE_STORE, useClass: RedisTimelineStore },
    { provide: VOICE_TOKENS, useClass: AgoraVoiceTokens },
  ],
})
export class WatchTogetherModule {}
