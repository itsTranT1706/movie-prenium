import { Participant } from '../entities/participant.entity';
import { RoomMessage } from '../entities/room-message.entity';

export enum PlaybackAction {
  PLAY = 'PLAY',
  PAUSE = 'PAUSE',
  SEEK = 'SEEK',
  SYNC = 'SYNC',
}

export interface PlaybackControl {
  action: PlaybackAction;
  state: 'playing' | 'paused';
  videoTime: number;
  serverTime: number;
  playbackRate: number;
}

export interface IRoomSyncService {
  broadcastPlaybackControl(
    roomId: string,
    control: PlaybackControl,
  ): Promise<void>;
  broadcastParticipantJoined(
    roomId: string,
    participant: Participant,
  ): Promise<void>;
  broadcastParticipantLeft(roomId: string, userId: string): Promise<void>;
  broadcastChatMessage(roomId: string, message: RoomMessage): Promise<void>;
  broadcastRoomClosed(roomId: string): Promise<void>;
}

export const ROOM_SYNC_SERVICE = Symbol('ROOM_SYNC_SERVICE');
