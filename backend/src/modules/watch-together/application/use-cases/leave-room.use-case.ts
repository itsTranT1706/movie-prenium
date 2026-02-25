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

    async execute(userId: string, roomId: string, isIntentionalClose: boolean = false): Promise<void> {
        // 1. Get room to check owner
        const room = await this.roomRepository.findById(roomId);
        if (!room) {
            return; // Room doesn't exist, nothing to do
        }

        // 2. Check if user is owner
        if (room.ownerId === userId) {
            if (isIntentionalClose) {
                // Owner explicitly closing room -> Delete room
                await this.roomRepository.delete(roomId);
                await this.roomSyncService.broadcastRoomClosed(roomId);
            } else {
                // Owner just disconnected/left temporarily -> Remove participant but keep room
                await this.roomRepository.removeParticipant(userId, roomId);
                await this.roomSyncService.broadcastParticipantLeft(roomId, userId);
            }
        } else {
            // Participant leaving -> Remove participant
            await this.roomRepository.removeParticipant(userId, roomId);
            await this.roomSyncService.broadcastParticipantLeft(roomId, userId);
        }

    // 2. Check if user is owner
    if (room.ownerId === userId) {
      if (isIntentionalClose) {
        // Owner explicitly closing room -> Delete room
        await this.roomRepository.delete(roomId);
        await this.roomSyncService.broadcastRoomClosed(roomId);
      } else {
        // Owner just disconnected/left temporarily -> Remove participant but keep room
        await this.roomRepository.removeParticipant(userId, roomId);
        await this.roomSyncService.broadcastParticipantLeft(roomId, userId);
      }
    } else {
      // Participant leaving -> Remove participant
      await this.roomRepository.removeParticipant(userId, roomId);
      await this.roomSyncService.broadcastParticipantLeft(roomId, userId);
    }

    // Check if room is empty and maybe close it?
    // This is handled above for owner, and could be extended for last participant
  }
}
