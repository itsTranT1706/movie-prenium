import { Inject, Injectable } from '@nestjs/common';
import {
  Room,
  ROOM_REPOSITORY,
  RoomError,
  RoomMessage,
  RoomParticipant,
  RoomRepositoryPort,
  VOICE_TOKENS,
  VoiceTokensPort,
} from '../../domain';
import { RoomAccessService } from '../services/room-access.service';

const RECENT_MESSAGES = 50;

export interface JoinedRoom {
  room: Room;
  participant: RoomParticipant;
  messages: RoomMessage[];
  agoraUid: number;
  agoraToken: string;
}

/** Lets someone in, or throws a RoomError saying why not. */
@Injectable()
export class JoinRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort,
    @Inject(VOICE_TOKENS) private readonly voice: VoiceTokensPort,
    private readonly access: RoomAccessService,
  ) {}

  async execute(roomId: string, userId: string, socketId: string, password?: string): Promise<JoinedRoom> {
    const room = await this.rooms.find({ id: roomId });
    if (!room) throw new RoomError('ROOM_NOT_FOUND');
    if (room.status === 'ENDED') throw new RoomError('ROOM_ENDED');

    const isOwner = room.ownerId === userId;
    const seat = room.participants?.find((p) => p.userId === userId);
    // Someone who sits in the room has given the password before.
    if (!isOwner && !seat) await this.access.check(room, userId, password);

    const role = isOwner ? 'OWNER' : (seat?.role ?? 'VIEWER');
    const participant = await this.rooms.seat({ roomId, userId, socketId, role });
    const [entered, messages] = await Promise.all([
      this.rooms.find({ id: roomId }),
      this.rooms.messages(roomId, RECENT_MESSAGES),
    ]);
    if (!entered) throw new RoomError('ROOM_NOT_FOUND');
    return {
      room: entered,
      participant,
      messages,
      agoraUid: participant.agoraUid,
      agoraToken: this.voice.tokenFor(room.agoraChannelName, participant.agoraUid),
    };
  }
}
