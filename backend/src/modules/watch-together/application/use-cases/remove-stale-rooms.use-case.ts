import { Inject, Injectable } from '@nestjs/common';
import { ROOM_REPOSITORY, RoomRepositoryPort } from '../../domain';

/** Rooms nobody has joined for this long are garbage. */
const STALE_MS = 6 * 3_600_000;

@Injectable()
export class RemoveStaleRoomsUseCase {
  constructor(@Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort) {}

  /** How many were removed. */
  execute(now = Date.now()): Promise<number> {
    return this.rooms.deleteEmptyBefore(new Date(now - STALE_MS));
  }
}
