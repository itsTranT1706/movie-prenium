import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Room, ROOM_REPOSITORY, RoomRepositoryPort } from '../../domain';

@Injectable()
export class GetRoomUseCase {
  constructor(@Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort) {}

  async execute(where: { id: string } | { publicCode: string }): Promise<Room> {
    const room = await this.rooms.find(where);
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }
}
