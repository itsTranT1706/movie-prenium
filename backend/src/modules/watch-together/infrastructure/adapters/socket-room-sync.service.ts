import { Injectable, Inject, forwardRef } from '@nestjs/common';
import {
  IRoomSyncService,
  PlaybackControl,
} from '../../domain/ports/room-sync.service.port';
import { Participant } from '../../domain/entities/participant.entity';
import { RoomMessage } from '../../domain/entities/room-message.entity';
import { WatchTogetherGateway } from '../gateways/watch-together.gateway';
import { resolveImageFieldsInTree } from '@/shared/infrastructure/cdn/cdn.util';

@Injectable()
export class SocketRoomSyncService implements IRoomSyncService {
  constructor(
    @Inject(forwardRef(() => WatchTogetherGateway))
    private gateway: WatchTogetherGateway,
  ) {}

  async broadcastPlaybackControl(
    roomId: string,
    control: PlaybackControl,
  ): Promise<void> {
    this.gateway.server.to(roomId).emit('playback-control', control);
  }

  async broadcastParticipantJoined(
    roomId: string,
    participant: Participant,
  ): Promise<void> {
    resolveImageFieldsInTree(participant);
    this.gateway.server.to(roomId).emit('participant-joined', participant);
  }

  async broadcastParticipantLeft(
    roomId: string,
    userId: string,
  ): Promise<void> {
    this.gateway.server.to(roomId).emit('participant-left', userId);
  }

  async broadcastChatMessage(
    roomId: string,
    message: RoomMessage,
  ): Promise<void> {
    resolveImageFieldsInTree(message);
    this.gateway.server.to(roomId).emit('chat-message', message);
  }

  async broadcastRoomClosed(roomId: string): Promise<void> {
    this.gateway.server.to(roomId).emit('room-closed');
  }
}
