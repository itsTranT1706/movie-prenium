import { Injectable, Inject } from '@nestjs/common';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import {
  IRoomSyncService,
  ROOM_SYNC_SERVICE,
} from '../../domain/ports/room-sync.service.port';

@Injectable()
export class LeaveRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
    @Inject(ROOM_SYNC_SERVICE)
    private readonly roomSyncService: IRoomSyncService,
  ) {}

  async execute(
    userId: string,
    roomId: string,
    isIntentionalClose: boolean = false,
  ): Promise<void> {
    // 1. Get room to check owner
    const room = await this.roomRepository.findById(roomId);
    if (!room) {
      return; // Room doesn't exist, nothing to do
    }

    if (isIntentionalClose && room.ownerId === userId) {
      // Owner explicitly closed the room via "Leave Room" button
      // Delete the room entirely. Prisma will handle cascading deletes for participants and messages.
      await this.roomRepository.delete(roomId);
      await this.roomSyncService.broadcastRoomClosed(roomId);
      return;
    }

    // 2. Remove participant regardless of owner status
    await this.roomRepository.removeParticipant(userId, roomId);

    if (room.ownerId === userId) {
      // Broadcast host-left if you want special UI handling
      await this.roomSyncService.broadcastParticipantLeft(roomId, userId);
    } else {
      await this.roomSyncService.broadcastParticipantLeft(roomId, userId);
    }
  }
}
