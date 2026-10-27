import { Module } from '@nestjs/common';
import { CreateRoomUseCase } from './application/use-cases/create-room.use-case';
import { GetRoomUseCase } from './application/use-cases/get-room.use-case';
import { GetRoomByCodeUseCase } from './application/use-cases/get-room-by-code.use-case';
import { JoinRoomUseCase } from './application/use-cases/join-room.use-case';
import { GetPublicRoomsUseCase } from './application/use-cases/get-public-rooms.use-case';
import { GetMyRoomsUseCase } from './application/use-cases/get-my-rooms.use-case';
import { SyncPlaybackUseCase } from './application/use-cases/sync-playback.use-case';
import { DeleteRoomUseCase } from './application/use-cases/delete-room.use-case';
import { SendChatMessageUseCase } from './application/use-cases/send-chat-message.use-case';
import { LeaveRoomUseCase } from './application/use-cases/leave-room.use-case';
import { PrismaRoomRepository } from './infrastructure/adapters/prisma-room.repository';
import { AgoraTokenService } from './infrastructure/adapters/agora-token.service';
import { SocketRoomSyncService } from './infrastructure/adapters/socket-room-sync.service';
import { RoomJanitorService } from './infrastructure/services/room-janitor.service';
import { RoomCacheService } from './infrastructure/services/room-cache.service';
import { WatchTogetherGateway } from './infrastructure/gateways/watch-together.gateway';
import { ROOM_REPOSITORY } from './domain/ports/room.repository.port';
import { AGORA_TOKEN_SERVICE } from './domain/ports/agora-token.service.port';
import { ROOM_SYNC_SERVICE } from './domain/ports/room-sync.service.port';
import { WatchTogetherController } from './infrastructure/controllers/watch-together.controller';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/infrastructure/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [WatchTogetherController],
  providers: [
    WatchTogetherGateway,
    RoomCacheService,
    RoomJanitorService,
    CreateRoomUseCase,
    GetRoomUseCase,
    GetRoomByCodeUseCase,
    GetPublicRoomsUseCase,
    GetMyRoomsUseCase,
    JoinRoomUseCase,
    SyncPlaybackUseCase,
    DeleteRoomUseCase,
    SendChatMessageUseCase,
    LeaveRoomUseCase,
    {
      provide: ROOM_REPOSITORY,
      useClass: PrismaRoomRepository,
    },
    {
      provide: AGORA_TOKEN_SERVICE,
      useClass: AgoraTokenService,
    },
    {
      provide: ROOM_SYNC_SERVICE,
      useClass: SocketRoomSyncService,
    },
  ],
  exports: [],
})
export class WatchTogetherModule {}
