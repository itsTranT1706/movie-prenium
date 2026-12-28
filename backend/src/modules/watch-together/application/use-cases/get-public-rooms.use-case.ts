import { Inject, Injectable } from '@nestjs/common';
import { Room, ROOM_REPOSITORY, RoomRepositoryPort } from '../../domain';

@Injectable()
export class GetPublicRoomsUseCase {
  constructor(@Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort) {}

  execute(limit: number): Promise<Room[]> {
    return this.rooms.listPublic(limit);
  }
}
