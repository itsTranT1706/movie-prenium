import { Inject, Injectable } from '@nestjs/common';
import { ROOM_REPOSITORY, RoomParticipant, RoomRepositoryPort } from '../../domain';

/** Keeps the seats in the database in step with the connections. */
@Injectable()
export class RoomSeating {
  constructor(@Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort) {}

  /** Back to the same seat through a new connection. Null when it was given up. */
  resume(roomId: string, userId: string, socketId: string): Promise<RoomParticipant | null> {
    return this.rooms.reseat(roomId, userId, socketId);
  }

  /** For someone who comes back: the owner may have changed the episode or the server meanwhile. */
  playing(roomId: string) {
    return this.rooms.playing(roomId);
  }

  /** With [heldBy] only if the person has not come back through another connection, maybe on another server. */
  leave(roomId: string, userId: string, heldBy?: string): Promise<boolean> {
    return this.rooms.unseat(roomId, userId, heldBy);
  }
}
