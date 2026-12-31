import type {
  NewParticipant,
  NewRoom,
  ParticipantRole,
  Room,
  RoomMessage,
  RoomParticipant,
  Timeline,
} from '../entities/room.entity';

export interface RoomRepositoryPort {
  /** Gives the room a code to type and a voice channel nobody can guess. */
  create(room: NewRoom): Promise<Room>;
  find(where: { id: string } | { publicCode: string }): Promise<Room | null>;
  /** Public rooms with someone in them, and new ones whose host has not come in yet. Newest first. */
  listPublic(limit: number): Promise<Room[]>;
  listOwned(ownerId: string, limit: number): Promise<Room[]>;
  /** False when it was already gone. */
  delete(id: string): Promise<boolean>;
  deleteEmptyBefore(createdBefore: Date): Promise<number>;

  /**
   * Seats someone, or gives a person who is already in the room their new connection. Throws a RoomError when the room
   * is gone or full; two people never get the last seat.
   */
  seat(participant: NewParticipant): Promise<RoomParticipant>;
  /** Points a seat at another connection of the same person. Null when they have no seat any more. */
  reseat(roomId: string, userId: string, socketId: string): Promise<RoomParticipant | null>;
  /** With [socketId] the seat is given up only if that connection still holds it. Returns whether it was. */
  unseat(roomId: string, userId: string, socketId?: string): Promise<boolean>;
  roleOf(roomId: string, userId: string): Promise<ParticipantRole | undefined>;

  timeline(id: string): Promise<(Timeline & { currentEpisode: number }) | null>;
  /** The episode and the server the room is on. */
  playing(id: string): Promise<{ currentEpisode: number; serverIndex: number } | null>;
  /** Does nothing for a room that is gone. */
  saveTimeline(
    id: string,
    timeline: Timeline,
    episode?: { currentEpisode: number; serverIndex: number },
  ): Promise<void>;

  addMessage(roomId: string, userId: string, content: string): Promise<RoomMessage>;
  /** The latest messages, oldest first. */
  messages(roomId: string, limit: number): Promise<RoomMessage[]>;
}

export const ROOM_REPOSITORY = Symbol('ROOM_REPOSITORY');
