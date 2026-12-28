import { Inject, Injectable } from '@nestjs/common';
import { Room, ROOM_REPOSITORY, RoomRepositoryPort } from '../../domain';

@Injectable()
export class GetMyRoomsUseCase {
  constructor(@Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort) {}

  execute(ownerId: string, limit: number): Promise<Room[]> {
    return this.rooms.listOwned(ownerId, limit);
  }
}
