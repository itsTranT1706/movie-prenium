import { Room, CreateRoomData, SyncState } from '../entities/room.entity';
import {
  Participant,
  CreateParticipantData,
} from '../entities/participant.entity';
import {
  RoomMessage,
  CreateMessageData,
} from '../entities/room-message.entity';
import { ParticipantRole, RoomVisibility } from '@prisma/client';

export interface IRoomRepository {
  // Room operations
  create(data: CreateRoomData): Promise<Room>;
  findById(id: string): Promise<Room | null>;
  findByPublicCode(publicCode: string): Promise<Room | null>;
  findPublicRooms(limit: number, offset: number): Promise<Room[]>;
  findByOwnerId(ownerId: string): Promise<Room[]>;
  findRoomsByOwner(
    ownerId: string,
    limit: number,
    offset: number,
  ): Promise<Room[]>;
  update(id: string, data: Partial<Room>): Promise<Room>;
  delete(id: string): Promise<void>;
  /** Deletes rooms with no participants created before `olderThan`; returns how many. */
  deleteStaleEmptyRooms(olderThan: Date): Promise<number>;
  updateSyncState(roomId: string, syncState: SyncState): Promise<void>;
  updateEpisode(
    roomId: string,
    currentEpisode: number,
    serverIndex: number,
    videoTime?: number,
  ): Promise<void>;
  findSyncStateById(roomId: string): Promise<SyncState | null>;

  // Participant operations
  addParticipant(data: CreateParticipantData): Promise<Participant>;
  removeParticipant(userId: string, roomId: string): Promise<void>;
  findParticipantsByRoomId(roomId: string): Promise<Participant[]>;
  findParticipantByUserAndRoom(
    userId: string,
    roomId: string,
  ): Promise<Participant | null>;
  updateParticipantRole(
    userId: string,
    roomId: string,
    role: ParticipantRole,
  ): Promise<Participant>;

  // Message operations
  createMessage(data: CreateMessageData): Promise<RoomMessage>;
  findMessagesByRoomId(roomId: string, limit: number): Promise<RoomMessage[]>;
}

export const ROOM_REPOSITORY = Symbol('ROOM_REPOSITORY');
