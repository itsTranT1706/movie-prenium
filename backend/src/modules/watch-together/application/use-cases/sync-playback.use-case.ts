import { Injectable, Inject, ForbiddenException } from '@nestjs/common';
import { PlaybackControlDto } from '../dto/playback-control.dto';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import {
  IRoomSyncService,
  ROOM_SYNC_SERVICE,
} from '../../domain/ports/room-sync.service.port';
import { ParticipantRole } from '@prisma/client';

@Injectable()
export class SyncPlaybackUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
    @Inject(ROOM_SYNC_SERVICE)
    private readonly roomSyncService: IRoomSyncService,
  ) {}

  async execute(
    userId: string,
    roomId: string,
    control: PlaybackControlDto,
    isSystemAction: boolean = false,
  ): Promise<void> {
    if (!isSystemAction) {
      const participant =
        await this.roomRepository.findParticipantByUserAndRoom(userId, roomId);

      if (!participant) {
        throw new ForbiddenException('Not a participant of this room');
      }

      if (participant.role === ParticipantRole.VIEWER) {
        // Viewers cannot control playback
        throw new ForbiddenException(
          'Only owner/moderator can control playback',
        );
      }
    }

    // Update Room Timeline State in database
    // Store the authoritative timeline state
    await this.roomRepository.updateSyncState(roomId, {
      state: control.state,
      videoTime: control.videoTime,
      serverTime: control.serverTime,
      playbackRate: control.playbackRate,
    });

    // Broadcast timeline state to all participants (only if not a system action)
    if (!isSystemAction) {
      await this.roomSyncService.broadcastPlaybackControl(roomId, {
        action: control.action,
        state: control.state,
        videoTime: control.videoTime,
        serverTime: control.serverTime,
        playbackRate: control.playbackRate,
      });
    }
  }
}
